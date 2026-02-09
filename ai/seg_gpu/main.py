#!/usr/bin/env python3
"""
S3 폴링 기반 GPU 서버 메인 스크립트
- S3에서 새 이미지 감지
- Segmentation 모델로 추론
- EC2 API로 결과 전송
"""
import json
import logging
import os
import time
from datetime import datetime
from pathlib import Path

import boto3
import requests
from botocore.exceptions import ClientError

import config

# 로깅 설정
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)
logger = logging.getLogger(__name__)


class ProcessedFileTracker:
    """처리된 파일 추적"""
    
    def __init__(self, record_file: str):
        self.record_file = record_file
        self.processed: set = set()
        self._load()
    
    def _load(self):
        if os.path.exists(self.record_file):
            with open(self.record_file, 'r') as f:
                self.processed = set(json.load(f))
            logger.info(f"처리된 파일 {len(self.processed)}개 로드됨")
    
    def _save(self):
        with open(self.record_file, 'w') as f:
            json.dump(list(self.processed), f)
    
    def is_processed(self, key: str) -> bool:
        return key in self.processed
    
    def mark_processed(self, key: str):
        self.processed.add(key)
        self._save()


class S3Poller:
    """S3 폴링"""
    
    def __init__(self, bucket: str, prefix: str = "", region: str = None):
        self.bucket = bucket
        self.prefix = prefix
        self.s3 = boto3.client('s3', region_name=region)
    
    def list_new_images(self, tracker: ProcessedFileTracker) -> list:
        """새로운 이미지 파일 목록 반환"""
        new_files = []
        try:
            paginator = self.s3.get_paginator('list_objects_v2')
            for page in paginator.paginate(Bucket=self.bucket, Prefix=self.prefix):
                for obj in page.get('Contents', []):
                    key = obj['Key']
                    # 이미지 파일만 (raw 폴더 우선)
                    if not key.lower().endswith(('.jpg', '.jpeg', '.png')):
                        continue
                    if '/labeled/' in key:  # labeled는 스킵 (이미 박스 그려진 것)
                        continue
                    if not tracker.is_processed(key):
                        new_files.append(key)
        except ClientError as e:
            logger.error(f"S3 목록 조회 실패: {e}")
        return new_files
    
    def download_file(self, key: str, local_path: str) -> bool:
        """S3에서 파일 다운로드"""
        try:
            os.makedirs(os.path.dirname(local_path), exist_ok=True)
            self.s3.download_file(self.bucket, key, local_path)
            logger.info(f"다운로드 완료: {key}")
            return True
        except ClientError as e:
            logger.error(f"다운로드 실패 ({key}): {e}")
            return False


class SegmentationModel:
    """YOLO Segmentation 모델 래퍼"""
    
    def __init__(self, model_path: str):
        self.model_path = model_path
        self.model = None
        self._load_model()
    
    def _load_model(self):
        """YOLO-seg 모델 로드"""
        from ultralytics import YOLO
        logger.info(f"YOLO-seg 모델 로드 중: {self.model_path}")
        self.model = YOLO(self.model_path)
        logger.info("모델 로드 완료")
    
    def predict(self, image_path: str) -> dict:
        """
        이미지에서 병해충 심각도 예측 (YOLO Segmentation)
        
        Returns:
            {
                "severity_score": 0.0 ~ 1.0,
                "severity_level": "low" | "medium" | "high" | "critical",
                "infected_area_ratio": 0.0 ~ 1.0,
                "detections": [...]
            }
        """
        import cv2
        
        # 이미지 로드
        image = cv2.imread(image_path)
        if image is None:
            logger.error(f"이미지 로드 실패: {image_path}")
            return {"error": "이미지 로드 실패"}
        
        img_h, img_w = image.shape[:2]
        total_pixels = img_h * img_w
        
        # YOLO 추론
        results = self.model.predict(image, conf=0.25, verbose=False)
        
        detections = []
        total_infected_pixels = 0
        max_conf = 0.0
        
        for r in results:
            if r.masks is None:
                continue
            
            for i, (mask, box) in enumerate(zip(r.masks.data, r.boxes)):
                conf = float(box.conf[0])
                cls_id = int(box.cls[0])
                cls_name = self.model.names[cls_id]
                
                # 마스크 면적 계산
                mask_np = mask.cpu().numpy()
                mask_pixels = mask_np.sum()
                
                total_infected_pixels += mask_pixels
                max_conf = max(max_conf, conf)
                
                detections.append({
                    "class": cls_name,
                    "confidence": round(conf, 3),
                    "mask_pixels": int(mask_pixels),
                    "bbox": box.xyxy[0].tolist()
                })
        
        # 감염 비율 계산
        infected_ratio = total_infected_pixels / total_pixels if total_pixels > 0 else 0
        infected_ratio = min(infected_ratio, 1.0)  # 최대 1.0
        
        # 심각도 점수 (감염 비율 + 신뢰도 가중 평균)
        severity_score = (infected_ratio * 0.7) + (max_conf * 0.3)
        severity_score = round(min(severity_score, 1.0), 3)
        
        # 심각도 레벨 결정
        if severity_score < 0.15:
            level = "low"
        elif severity_score < 0.35:
            level = "medium"
        elif severity_score < 0.6:
            level = "high"
        else:
            level = "critical"
        
        result = {
            "severity_score": severity_score,
            "severity_level": level,
            "infected_area_ratio": round(infected_ratio, 4),
            "detection_count": len(detections),
            "max_confidence": round(max_conf, 3),
            "detections": detections,
            "timestamp": datetime.now().isoformat()
        }
        
        logger.info(f"추론 결과: score={severity_score}, level={level}, detections={len(detections)}")
        return result


class APIClient:
    """EC2 API 클라이언트 (테스트 모드 지원)"""
    
    def __init__(self, base_url: str):
        self.base_url = base_url.rstrip('/')
        # 테스트 모드면 결과 저장 폴더 생성
        if config.TEST_MODE:
            os.makedirs(config.RESULTS_DIR, exist_ok=True)
            logger.info(f"테스트 모드: 결과를 {config.RESULTS_DIR}에 저장")
    
    def send_result(self, s3_key: str, result: dict) -> bool:
        """추론 결과를 EC2 API로 전송 또는 로컬 저장"""
        payload = {
            "s3_key": s3_key,
            "bucket": config.S3_BUCKET,
            "result": result
        }
        
        # 테스트 모드: 로컬 파일로 저장
        if config.TEST_MODE:
            filename = s3_key.replace("/", "_").replace("\\", "_")
            result_path = os.path.join(config.RESULTS_DIR, f"{filename}.json")
            with open(result_path, 'w', encoding='utf-8') as f:
                json.dump(payload, f, ensure_ascii=False, indent=2)
            logger.info(f"[테스트] 결과 저장: {result_path}")
            return True
        
        # 실제 모드: API 전송
        endpoint = f"{self.base_url}{config.API_ENDPOINT}"
        try:
            response = requests.post(endpoint, json=payload, timeout=30)
            if response.status_code == 200:
                logger.info(f"결과 전송 성공: {s3_key}")
                return True
            else:
                logger.error(f"결과 전송 실패 ({response.status_code}): {response.text}")
                return False
        except requests.RequestException as e:
            logger.error(f"API 요청 실패: {e}")
            return False


def main():
    logger.info("=" * 50)
    logger.info("GPU 서버 시작 (S3 폴링 모드)")
    logger.info(f"S3 버킷: {config.S3_BUCKET}")
    logger.info(f"폴링 주기: {config.POLL_INTERVAL}초")
    logger.info(f"테스트 모드: {config.TEST_MODE}")
    logger.info("=" * 50)
    
    # 컴포넌트 초기화
    tracker = ProcessedFileTracker(config.PROCESSED_RECORD_FILE)
    poller = S3Poller(config.S3_BUCKET, config.S3_PREFIX, config.AWS_REGION)
    model = SegmentationModel(config.MODEL_PATH)
    api_client = APIClient(config.API_BASE_URL)
    
    # 다운로드 디렉터리 생성
    os.makedirs(config.DOWNLOAD_DIR, exist_ok=True)
    
    try:
        while True:
            # 새 이미지 확인
            new_files = poller.list_new_images(tracker)
            
            if new_files:
                logger.info(f"새 이미지 {len(new_files)}개 발견")
            
            for s3_key in new_files:
                # 다운로드
                local_path = os.path.join(config.DOWNLOAD_DIR, os.path.basename(s3_key))
                if not poller.download_file(s3_key, local_path):
                    continue
                
                # 추론
                try:
                    result = model.predict(local_path)
                except Exception as e:
                    logger.error(f"추론 실패 ({s3_key}): {e}")
                    continue
                
                # 결과 전송
                api_client.send_result(s3_key, result)
                
                # 처리 완료 기록
                tracker.mark_processed(s3_key)
                
                # 로컬 파일 정리 (선택적)
                try:
                    os.remove(local_path)
                except OSError:
                    pass
            
            # 대기
            time.sleep(config.POLL_INTERVAL)
            
    except KeyboardInterrupt:
        logger.info("사용자에 의해 종료됨")


if __name__ == "__main__":
    main()
