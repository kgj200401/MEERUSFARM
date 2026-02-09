"""GPU 서버 설정"""

# AWS S3 설정
S3_BUCKET = "meerusfarm-strawberry-2026"
S3_PREFIX = ""  # 특정 폴더만 감시하려면 설정 (예: "captures/")
AWS_REGION = "ap-northeast-2"

# 폴링 설정
POLL_INTERVAL = 10  # 초 단위 (S3 체크 주기)
PROCESSED_RECORD_FILE = "processed_files.json"  # 이미 처리한 파일 기록

# Segmentation 모델 설정 (YOLO-seg)
MODEL_PATH = "./models/seg_best.pt"  # GPU 서버에서의 모델 경로

# EC2 API 서버 설정 (결과 전송)
API_BASE_URL = "http://43.203.217.101:3000"  # EC2 API 주소
API_ENDPOINT = "/api/severity"  # 심각도 결과 전송 엔드포인트

# 테스트 모드 설정
TEST_MODE = True  # True: API 전송 안 하고 로컬에 결과 저장 / False: 실제 API 전송
RESULTS_DIR = "./results"  # 테스트 모드에서 결과 저장 폴더

# EC2 API 전송 여부 (API 미확정 시 False로 유지)
SEND_TO_EC2 = False

# 로컬 작업 디렉터리
DOWNLOAD_DIR = "./downloads"
