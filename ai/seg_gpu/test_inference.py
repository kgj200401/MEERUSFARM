#!/usr/bin/env python3
"""
YOLO Segmentation 모델 추론 테스트 스크립트
- 로컬 이미지에서 병해충 탐지
- 심각도 계산
- 결과 시각화 및 저장
"""
import os
import json
from datetime import datetime

import cv2
import numpy as np
from ultralytics import YOLO

import config


def load_model(model_path):
    """YOLO Segmentation 모델 로드"""
    print("=" * 60)
    print("YOLO 모델 로드 중...")
    print("=" * 60)
    print(f"모델 경로: {model_path}")
    
    if not os.path.exists(model_path):
        print(f"❌ 모델 파일이 없습니다: {model_path}")
        return None
    
    try:
        import torch
        model = YOLO(model_path)
        
        # GPU 사용 가능 여부 확인
        if torch.cuda.is_available():
            print(f"   🚀 GPU 모드: {torch.cuda.get_device_name(0)}")
        else:
            print("   ⚠️ CPU 모드로 실행")
        
        print(f"✅ 모델 로드 완료!")
        print(f"   클래스: {model.names}")
        return model
    except Exception as e:
        print(f"❌ 모델 로드 실패: {e}")
        return None


def predict_image(model, image_path, conf_threshold=0.25):
    """
    이미지에서 병해충 심각도 예측 (YOLO Segmentation)
    
    Returns:
        tuple: (result_dict, yolo_results, image)
        - result_dict: 심각도 정보가 담긴 딕셔너리
        - yolo_results: YOLO 추론 결과 (시각화에 재사용)
        - image: 로드된 이미지 (시각화에 재사용)
    """
    print("\n" + "=" * 60)
    print("이미지 추론 시작")
    print("=" * 60)
    print(f"이미지: {image_path}")
    print(f"신뢰도 임계값: {conf_threshold}")
    
    # 이미지 로드
    image = cv2.imread(image_path)
    if image is None:
        print(f"❌ 이미지 로드 실패: {image_path}")
        return {"error": "이미지 로드 실패"}
    
    img_h, img_w = image.shape[:2]
    total_pixels = img_h * img_w
    print(f"이미지 크기: {img_w} x {img_h} ({total_pixels:,} pixels)")
    
    # YOLO 추론 (GPU 사용)
    print("\n🔍 YOLO 추론 중...")
    results = model.predict(image, conf=conf_threshold, verbose=False)
    
    # 정상 클래스 (감염으로 계산하지 않음)
    NORMAL_CLASSES = ['strawberry']  # 필요시 추가 'leaf', 'flower'
    
    detections = []
    disease_detections = []  # 병해충만
    total_infected_pixels = 0
    max_disease_conf = 0.0  # 병해충 신뢰도
    
    # 결과 파싱
    for r in results:
        if r.masks is None:
            print("⚠️ 탐지된 객체가 없습니다.")
            continue
        
        print(f"\n📊 탐지된 객체: {len(r.masks)} 개")
        
        for i, (mask, box) in enumerate(zip(r.masks.data, r.boxes)):
            conf = float(box.conf[0])
            cls_id = int(box.cls[0])
            cls_name = model.names[cls_id]
            
            # 마스크 면적 계산
            mask_np = mask.cpu().numpy()
            mask_pixels = mask_np.sum()
            mask_ratio = mask_pixels / total_pixels
            
            # 병해충 클래스만 감염 면적에 추가
            is_disease = cls_name.lower() not in [c.lower() for c in NORMAL_CLASSES]
            if is_disease:
                total_infected_pixels += mask_pixels
                max_disease_conf = max(max_disease_conf, conf)
                disease_detections.append(cls_name)
            
            # 바운딩 박스
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            
            detections.append({
                "id": i + 1,
                "class": cls_name,
                "confidence": round(conf, 3),
                "mask_pixels": int(mask_pixels),
                "mask_ratio": round(mask_ratio, 4),
                "bbox": [round(x1), round(y1), round(x2), round(y2)],
                "is_disease": is_disease
            })
            
            status = "🔴 병해충" if is_disease else "🟢 정상"
            print(f"  [{i+1}] {cls_name} ({status})")
            print(f"      신뢰도: {conf:.3f}")
            print(f"      픽셀: {int(mask_pixels):,} ({mask_ratio*100:.2f}%)")
            print(f"      위치: ({int(x1)}, {int(y1)}) ~ ({int(x2)}, {int(y2)})")
    
    # 전체 감염 비율 계산 (병해충만)
    infected_ratio = total_infected_pixels / total_pixels if total_pixels > 0 else 0
    infected_ratio = min(infected_ratio, 1.0)  # 최대 1.0
    
    # 심각도 점수 (병해충이 없으면 0)
    if max_disease_conf > 0:
        # 감염 비율 70% + 병해충 신뢰도 30%
        severity_score = (infected_ratio * 0.7) + (max_disease_conf * 0.3)
        severity_score = round(min(severity_score, 1.0), 3)
    else:
        # 병해충 없음 → 심각도 0
        severity_score = 0.0
    
    # 심각도 레벨 결정
    if severity_score == 0.0:
        level = "normal"
        level_kr = "정상"
    elif severity_score < 0.15:
        level = "low"
        level_kr = "낮음"
    elif severity_score < 0.35:
        level = "medium"
        level_kr = "보통"
    elif severity_score < 0.6:
        level = "high"
        level_kr = "높음"
    else:
        level = "critical"
        level_kr = "매우 높음"
    
    # 병해충 개수
    disease_count = len([d for d in detections if d.get('is_disease', False)])
    
    # 결과 요약
    result = {
        "image_path": image_path,
        "image_size": {"width": img_w, "height": img_h},
        "severity_score": severity_score,
        "severity_level": level,
        "infected_area_ratio": round(infected_ratio, 4),
        "detection_count": len(detections),
        "disease_count": disease_count,
        "max_disease_confidence": round(max_disease_conf, 3),
        "detections": detections,
        "timestamp": datetime.now().isoformat()
    }
    
    # 결과 출력
    print("\n" + "=" * 60)
    print("📈 추론 결과 요약")
    print("=" * 60)
    print(f"🎯 심각도 점수: {severity_score} / 1.0")
    print(f"📊 심각도 등급: {level.upper()} ({level_kr})")
    print(f"🔴 감염 비율: {infected_ratio*100:.2f}% ({int(total_infected_pixels):,} pixels)")
    print(f"🔍 전체 탐지: {len(detections)} 개 (병해충: {disease_count}개)")
    print(f"💯 병해충 최대 신뢰도: {max_disease_conf:.3f}")
    
    # 결과, YOLO results, 이미지를 함께 반환 (재사용 위해)
    return result, results, image


def save_result(result, timestamp, output_dir="./inference_results"):
    """추론 결과를 JSON으로 저장"""
    os.makedirs(output_dir, exist_ok=True)
    
    # 파일명 생성
    basename = os.path.basename(result['image_path']).split('.')[0]
    output_path = os.path.join(output_dir, f"{basename}_{timestamp}.json")
    
    # JSON 저장
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    
    print(f"\n💾 결과 저장: {output_path}")
    return output_path


def save_segmentation_masks(model, image, yolo_results, result, timestamp, output_dir="./inference_results"):
    """
    원본 이미지와 비교 이미지 저장
    
    Args:
        model: YOLO 모델
        image: 원본 이미지 (numpy array)
        yolo_results: YOLO 추론 결과 (재사용)
        result: 심각도 결과 딕셔너리
        timestamp: 파일명에 사용할 타임스탬프
        output_dir: 출력 폴더
    """
    print("\n" + "=" * 60)
    print("이미지 저장")
    print("=" * 60)
    
    img_h, img_w = image.shape[:2]
    results = yolo_results
    
    # 출력 폴더 생성
    os.makedirs(output_dir, exist_ok=True)
    basename = os.path.basename(result['image_path']).split('.')[0]
    
    saved_files = []
    
    # 1. 원본 이미지 저장
    original_path = os.path.join(output_dir, f"{basename}_{timestamp}_01_original.jpg")
    cv2.imwrite(original_path, image)
    print(f"📷 원본 이미지: {original_path}")
    saved_files.append(original_path)
    
    # 마스크가 없으면 종료
    if results[0].masks is None:
        print("⚠️ 탐지된 객체가 없어 비교 이미지를 생성할 수 없습니다.")
        return saved_files
    
    # 2. 클래스별 오버레이 생성 (comparison용)
    class_overlays = {}
    
    for r in results:
        if r.masks is None:
            continue
        
        for i, (mask, box) in enumerate(zip(r.masks.data, r.boxes)):
            cls_id = int(box.cls[0])
            cls_name = model.names[cls_id]
            
            # 마스크를 원본 이미지 크기로 리사이즈
            mask_np = mask.cpu().numpy()
            mask_resized = cv2.resize(mask_np, (img_w, img_h))
            mask_binary = (mask_resized > 0.5).astype(np.uint8) * 255
            
            # 클래스별로 누적
            if cls_name not in class_overlays:
                class_overlays[cls_name] = np.zeros((img_h, img_w), dtype=np.uint8)
            
            class_overlays[cls_name] = cv2.bitwise_or(class_overlays[cls_name], mask_binary)
    
    # 3. 첫 번째 클래스의 오버레이 이미지 생성 (comparison용)
    if class_overlays:
        first_cls_name = list(class_overlays.keys())[0]
        cls_mask = class_overlays[first_cls_name]
        
        # 빨간색 오버레이 생성
        overlay_image = image.copy()
        red_overlay = np.zeros_like(image)
        red_overlay[:, :, 2] = cls_mask
        overlay_image = cv2.addWeighted(image, 0.7, red_overlay, 0.3, 0)
        
        # 4. 비교 이미지 생성 (annotated + original + overlay)
        annotated = results[0].plot()
        comparison = create_comparison_image(annotated, image, overlay_image, first_cls_name, result)
        comparison_path = os.path.join(output_dir, f"{basename}_{timestamp}_03_comparison.jpg")
        cv2.imwrite(comparison_path, comparison)
        print(f"📊 비교 이미지: {comparison_path}")
        saved_files.append(comparison_path)
    
    print(f"\n✅ 총 {len(saved_files)}개 파일 저장 완료")
    return saved_files


def create_comparison_image(annotated, original, overlay, cls_name, result):
    """annotated, original, overlay를 나란히 배치한 비교 이미지 생성"""
    h, w = original.shape[:2]
    
    # annotated 크기 맞추기 (혹시 다를 경우)
    if annotated.shape[:2] != (h, w):
        annotated = cv2.resize(annotated, (w, h))
    
    # 3개 이미지를 가로로 배치
    comparison = np.hstack([annotated, original, overlay])
    
    # 텍스트 정보 추가
    font = cv2.FONT_HERSHEY_SIMPLEX
    font_scale = 0.8
    thickness = 2
    
    # 각 이미지 상단에 제목 추가
    cv2.putText(comparison, "Annotated", (10, 30), font, font_scale, (255, 255, 255), thickness)
    cv2.putText(comparison, "Original", (w + 10, 30), font, font_scale, (255, 255, 255), thickness)
    cv2.putText(comparison, f"Overlay ({cls_name})", (w*2 + 10, 30), font, font_scale, (255, 255, 255), thickness)
    
    # 하단에 심각도 정보 추가
    info_y = h - 60
    severity_text = f"Severity: {result['severity_level'].upper()} ({result['severity_score']:.3f})"
    ratio_text = f"Infected Area: {result['infected_area_ratio']*100:.2f}%"
    detect_text = f"Detections: {result['detection_count']}"
    
    cv2.putText(comparison, severity_text, (10, info_y), font, font_scale, (0, 255, 255), thickness)
    cv2.putText(comparison, ratio_text, (10, info_y + 30), font, font_scale, (0, 255, 255), thickness)
    cv2.putText(comparison, detect_text, (w + 10, info_y + 30), font, font_scale, (0, 255, 255), thickness)
    
    return comparison


def visualize_result(yolo_results, result, timestamp, output_dir="./inference_results"):
    """
    추론 결과를 이미지에 시각화 (YOLO 기본 출력)
    
    Args:
        yolo_results: YOLO 추론 결과 (재사용)
        result: 심각도 결과 딕셔너리
        timestamp: 파일명에 사용할 타임스탬프
        output_dir: 출력 폴더
    """
    # 결과 이미지 생성 (YOLO 내장 시각화)
    annotated = yolo_results[0].plot()
    
    # 심각도 정보 텍스트 추가
    severity_text = f"Severity: {result['severity_level'].upper()} ({result['severity_score']:.3f})"
    ratio_text = f"Infected: {result['infected_area_ratio']*100:.2f}%"
    
    cv2.putText(annotated, severity_text, (10, 30), 
                cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 2)
    cv2.putText(annotated, ratio_text, (10, 70), 
                cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 2)
    
    # 저장
    os.makedirs(output_dir, exist_ok=True)
    basename = os.path.basename(result['image_path']).split('.')[0]
    output_path = os.path.join(output_dir, f"{basename}_{timestamp}_00_annotated.jpg")
    
    cv2.imwrite(output_path, annotated)
    print(f"\n🖼️  YOLO 기본 시각화: {output_path}")
    
    return output_path


def list_local_images(directory="./test_downloads"):
    """로컬 폴더의 이미지 파일 목록"""
    if not os.path.exists(directory):
        return []
    
    image_files = []
    for file in os.listdir(directory):
        if file.lower().endswith(('.jpg', '.jpeg', '.png')):
            image_files.append(os.path.join(directory, file))
    
    return sorted(image_files)


def main():
    print("\n🚀 YOLO Segmentation 추론 테스트\n")
    
    # 1. 모델 로드
    model = load_model(config.MODEL_PATH)
    if model is None:
        print("\n⚠️ 모델을 로드할 수 없습니다.")
        print(f"💡 다음을 확인하세요:")
        print(f"   - 모델 파일: {config.MODEL_PATH}")
        print(f"   - ultralytics 패키지 설치 여부")
        return
    
    # 2. 테스트할 이미지 선택
    print("\n" + "=" * 60)
    print("테스트 이미지 선택")
    print("=" * 60)
    
    # 로컬 이미지 확인
    local_images = list_local_images("./test_downloads")
    
    # if local_images:
    #     print("\n📁 다운로드된 이미지:")
    #     for i, img_path in enumerate(local_images, 1):
    #         size_mb = os.path.getsize(img_path) / (1024 * 1024)
    #         print(f"  [{i}] {os.path.basename(img_path)} ({size_mb:.2f} MB)")
        
    #     print("\n테스트할 이미지 번호를 입력하세요 (엔터=첫번째):")
    #     choice = input("이미지 번호: ").strip()
        
    #     if choice.isdigit() and 1 <= int(choice) <= len(local_images):
    #         image_path = local_images[int(choice) - 1]
    #     else:
    #         image_path = local_images[0]
    # else:
    #     print("⚠️ test_downloads 폴더에 이미지가 없습니다.")
    #     print("\n직접 이미지 경로를 입력하세요:")
    #     image_path = input("경로: ").strip()
        
    #     if not os.path.exists(image_path):
    #         print(f"❌ 파일이 없습니다: {image_path}")
    #         return

    if local_images:
        for i, img_path in enumerate(local_images, 1):
            size_mb = os.path.getsize(img_path) / (1024 * 1024)
            print(f"  [{i}] {os.path.basename(img_path)} ({size_mb:.2f} MB)")

        for image_path in local_images:
            # 3. 추론 실행
            result, yolo_results, image = predict_image(model, image_path, conf_threshold=0.25)
    
            if "error" in result:
                print("\n❌ 추론 실패")
                return
    
            # 저장용 타임스탬프 생성 (모든 파일에 동일하게 적용)
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            
            # 4. 결과 저장
            print("\n" + "=" * 60)
            print("결과 저장 옵션")
            print("=" * 60)

            # 추론 결과 JSON 저장
            save_result(result, timestamp)
            
            # YOLO 기본 시각화 저장 (추론 결과 재사용)
            visualize_result(yolo_results, result, timestamp)
            
            # 세그멘테이션 마스크 및 비교 이미지 저장 (추론 결과 재사용)
            save_segmentation_masks(model, image, yolo_results, result, timestamp)
    
            # 5. 완료
            print("\n" + "=" * 60)
            print("✅ 추론 테스트 완료!")
            print("=" * 60)
            print("\n다음 단계:")
            print("  1. inference_results 폴더의 결과 확인")
            print("  2. main.py로 전체 파이프라인 실행")


if __name__ == "__main__":
    main()
