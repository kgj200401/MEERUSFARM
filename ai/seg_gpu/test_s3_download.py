#!/usr/bin/env python3
"""
S3 다운로드 테스트 스크립트
- S3 버킷의 날짜별 폴더 확인
- 특정 날짜/섹터의 raw 이미지만 가져오기
- 첫 번째 이미지 다운로드 테스트
"""
import os
import boto3
from botocore.exceptions import ClientError
import config


def list_date_folders():
    """날짜별 폴더 목록 확인"""
    print("=" * 60)
    print(f"S3 버킷: {config.S3_BUCKET}")
    print(f"날짜별 폴더 확인 중...")
    print("=" * 60)
    
    s3 = boto3.client('s3', region_name=config.AWS_REGION)
    
    try:
        # 날짜 폴더 목록 가져오기 (delimiter='/'로 폴더만)
        response = s3.list_objects_v2(
            Bucket=config.S3_BUCKET,
            Prefix=config.S3_PREFIX,
            Delimiter='/'
        )
        
        date_folders = []
        if 'CommonPrefixes' in response:
            for prefix in response['CommonPrefixes']:
                folder = prefix['Prefix'].rstrip('/')
                date_folders.append(folder)
                print(f"  [{len(date_folders)}] {folder}")
        
        if not date_folders:
            print("❌ 날짜 폴더가 없습니다.")
        else:
            print(f"\n✅ 총 {len(date_folders)}개의 날짜 폴더 발견")
        
        return date_folders
        
    except ClientError as e:
        print(f"❌ S3 접근 실패: {e}")
        return []


def list_s3_images(prefix="", only_raw=True, limit=10):
    """S3 버킷의 이미지 파일 목록 확인 (raw 폴더만)"""
    print("\n" + "=" * 60)
    print(f"이미지 파일 확인")
    print(f"검색 경로: {prefix if prefix else '(전체)'}")
    print(f"raw 폴더만: {only_raw}")
    print("=" * 60)
    
    s3 = boto3.client('s3', region_name=config.AWS_REGION)
    
    try:
        # S3 객체 목록 가져오기
        paginator = s3.get_paginator('list_objects_v2')
        pages = paginator.paginate(
            Bucket=config.S3_BUCKET,
            Prefix=prefix
        )
        
        # 이미지 파일만 필터링
        image_files = []
        for page in pages:
            if 'Contents' not in page:
                continue
                
            for obj in page['Contents']:
                key = obj['Key']
                
                # 이미지 확장자 확인
                if not key.lower().endswith(('.jpg', '.jpeg', '.png')):
                    continue
                
                # labeled 폴더는 제외
                if '/labeled/' in key:
                    continue
                
                # raw 폴더만 (옵션)
                if only_raw and '/raw/' not in key:
                    continue
                
                image_files.append(key)
                
                if len(image_files) <= limit:
                    size_mb = obj['Size'] / (1024 * 1024)
                    print(f"  [{len(image_files)}] {key} ({size_mb:.2f} MB)")
        
        if not image_files:
            print("❌ 이미지 파일이 없습니다.")
        else:
            if len(image_files) > limit:
                print(f"  ... (나머지 {len(image_files) - limit}개 생략)")
            print(f"\n✅ 총 {len(image_files)}개의 이미지 파일 발견")
        
        return image_files
        
    except ClientError as e:
        print(f"❌ S3 접근 실패: {e}")
        return []


def download_image(s3_key, download_dir="./test_downloads"):
    """S3에서 이미지 다운로드"""
    print("\n" + "=" * 60)
    print(f"이미지 다운로드 시작")
    print("=" * 60)
    print(f"S3 키: {s3_key}")
    
    # 다운로드 폴더 생성
    os.makedirs(download_dir, exist_ok=True)
    
    # 로컬 파일 경로
    filename = os.path.basename(s3_key)
    local_path = os.path.join(download_dir, filename)
    
    print(f"저장 위치: {local_path}")
    
    # S3 다운로드
    s3 = boto3.client('s3', region_name=config.AWS_REGION)
    
    try:
        s3.download_file(config.S3_BUCKET, s3_key, local_path)
        
        # 다운로드 확인
        if os.path.exists(local_path):
            file_size = os.path.getsize(local_path) / (1024 * 1024)
            print(f"✅ 다운로드 성공! (크기: {file_size:.2f} MB)")
            print(f"   파일 위치: {os.path.abspath(local_path)}")
            return local_path
        else:
            print("❌ 파일 다운로드 실패")
            return None
            
    except ClientError as e:
        print(f"❌ 다운로드 실패: {e}")
        return None


def main():
    print("\n🚀 S3 다운로드 테스트 시작\n")
    
    # 옵션 선택
    print("=" * 60)
    print("테스트 옵션을 선택하세요:")
    print("  1. 전체 버킷에서 raw 이미지 검색")
    print("  2. 날짜 폴더 목록 확인 후 특정 날짜만 검색")
    print("=" * 60)
    
    choice = input("\n선택 (1 또는 2, 엔터=1): ").strip()
    
    search_prefix = ""
    
    if choice == "2":
        # 날짜 폴더 목록 확인
        date_folders = list_date_folders()
        
        if not date_folders:
            print("\n⚠️ 사용 가능한 날짜 폴더가 없습니다.")
            return
        
        # 날짜 선택
        print(f"\n검색할 날짜 폴더 번호를 입력하세요 (엔터=첫번째):")
        folder_idx = input("폴더 번호: ").strip()
        
        if folder_idx.isdigit() and 1 <= int(folder_idx) <= len(date_folders):
            search_prefix = date_folders[int(folder_idx) - 1] + "/"
        else:
            search_prefix = date_folders[0] + "/"
        
        print(f"\n📂 선택된 경로: {search_prefix}")
    
    # 이미지 목록 확인
    images = list_s3_images(prefix=search_prefix, only_raw=True, limit=10)
    
    if not images:
        print("\n⚠️ 다운로드할 이미지가 없습니다.")
        print("\n💡 팁:")
        print("  - config.py의 S3_PREFIX 값 확인")
        print("  - S3 버킷에 raw 폴더가 있는지 확인")
        return
    
    # 첫 번째 이미지 다운로드
    print(f"\n📥 첫 번째 이미지를 다운로드합니다...")
    first_image = images[0]
    
    local_file = download_image(first_image)
    
    if local_file:
        print("\n" + "=" * 60)
        print("✅ 테스트 성공!")
        print("=" * 60)
        print(f"다운로드된 파일: {local_file}")
        print(f"\n발견된 이미지: {len(images)}개")
        print(f"검색 경로: {search_prefix if search_prefix else '(전체)'}")
        print("\n다음 단계:")
        print("  1. 다운로드된 이미지 파일 확인")
        print("  2. YOLO 모델로 추론 테스트")
    else:
        print("\n❌ 테스트 실패")


if __name__ == "__main__":
    main()
