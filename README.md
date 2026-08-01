# Meer Us Farm

> 환경 데이터와 자율주행 로봇의 비전 정보를 결합해 딸기 농장의 생육 환경과 병해 위험을 관리하는 스마트팜 통합 플랫폼

Meer Us Farm은 농장 센서, 엣지 로봇, 중앙 웹 서버, GPU 서버를 분리해 구성한 프로젝트입니다. 농장에서는 온·습도, 조도, 토양 및 pH 데이터를 수집하고, Jetson 기반 로봇은 작물 이미지를 촬영하며 병해 의심 구역을 탐색합니다. 중앙 서버는 사용자·농장·로봇·리포트 데이터를 관리하고 React 대시보드로 상태와 이력을 제공합니다.

![Meer Us Farm 시스템 아키텍처](assets/Architecture.png)

## 주요 기능

### 웹 관리 서비스

- JWT 기반 회원가입, 로그인, 토큰 갱신 및 계정 관리
- 농장·구역·로봇 등록과 환경 임계값 설정
- 농장 환경 지표, 경고 로그 및 로봇 상태 대시보드
- 로봇 모드 전환, 작업/일시정지/복귀 명령과 일정 관리
- 구역별 촬영 이미지 갤러리와 분석 리포트 조회
- FAQ 및 OpenAI API 기반 질의 기능

### 농장·로봇 시스템

- ESP32/라즈베리파이를 이용한 DHT11 등 환경 센서 연동
- MQTT를 통한 센서 데이터 전달
- Jetson Orin Nano 카메라와 YOLO/TensorRT 기반 병해 탐지 자산
- ROS 2 기반 로봇 암 역기구학, 호밍, 조인트 명령 및 키보드 조작
- STM32F446RE, FreeRTOS, micro-ROS 기반 5축 로봇 암 제어
- 촬영 이미지의 AWS S3 저장 및 GPU 서버 분석 구조

## 시스템 구성

| 영역 | 역할 | 주요 구성 |
| --- | --- | --- |
| Farm | 환경 데이터 수집 및 로봇 운용 | Raspberry Pi 5, ESP32, DHT11, MQTT, Jetson Orin Nano |
| Robot | 자율주행·영상 수집·로봇 암 제어 | ROS 2 Humble, micro-ROS, STM32F446RE, FreeRTOS |
| Central Server | 서비스 API, 데이터 관리, 웹 UI | Django REST Framework, SQLite, React, Vite |
| GPU Server | 고비용 영상 분석 | PyTorch, Ultralytics, YOLO segmentation |
| Storage | 원본 및 분석 이미지 공유 | AWS S3 |

센서와 로봇처럼 현장 응답성이 필요한 처리는 Farm 영역에 두고, 사용자·농장 데이터와 웹 서비스는 중앙 서버에서 관리합니다. GPU가 필요한 세그멘테이션은 별도 서버로 분리하고 S3를 이미지 전달 경로로 사용해 엣지 장치의 연산 부담을 줄이는 구조입니다.

## 기술 스택

- Frontend: React 19, Vite 7, React Router, Axios, Tailwind CSS
- Backend: Python 3.12, Django 6, Django REST Framework, Simple JWT, SQLite
- AI/Vision: PyTorch, Ultralytics, OpenCV, TensorRT 모델 자산
- Robot: ROS 2 Humble, micro-ROS, ikpy, RViz, STM32 HAL, FreeRTOS
- Device/Communication: Jetson Orin Nano, Raspberry Pi 5, ESP32, MQTT, Serial
- Infrastructure: Docker Compose, Mosquitto, AWS S3

## 저장소 구조

```text
.
├── frontend/              # React/Vite 관리 웹
├── backend/               # Django REST API 및 SQLite 모델
├── ai/
│   ├── det/               # Jetson 탐지 모델, 캡처 결과, 환경별 의존성
│   └── gpu_server/        # GPU 세그멘테이션 모델 및 분석 결과
├── robot_ws/src/          # ROS 2 워크스페이스와 6개 패키지
├── Compact_microros/      # STM32F446RE + FreeRTOS + micro-ROS 펌웨어
├── sensor_to_rpi/         # ESP32 센서 수집 Arduino 스케치
├── exec/                  # 실행 환경, 하드웨어 연결, 시연 문서
├── assets/                # README 아키텍처 이미지
├── docker-compose.yml
└── mosquitto.conf
```

ROS 2 패키지는 다음과 같이 나뉩니다.

| 패키지 | 역할 |
| --- | --- |
| `compact_bringup` | 로봇 description, micro-ROS agent, 제어 노드 통합 실행 |
| `compact_control` | IK 서비스, 호밍, 조인트 명령 수신·재발행 |
| `compact_description` | URDF/Xacro, mesh, RViz/Gazebo 설정 |
| `compact_hardware` | STM32 시리얼 포트 탐색 및 micro-ROS agent 실행 |
| `compact_msgs` | 로봇 제어용 사용자 정의 서비스 |
| `compact_teleop` | 키보드 원격 조작 |

## 시작하기

### 사전 요구사항

웹 서비스만 실행할 경우 다음 환경이 필요합니다.

- Python 3.12
- Node.js 22 및 npm
- Git

전체 로봇 시스템에는 Ubuntu 22.04, ROS 2 Humble, `colcon`, micro-ROS agent, STM32 빌드 도구와 실제 하드웨어가 추가로 필요합니다.

### 1. 저장소 복제

```bash
git clone <repository-url>
cd S14P11C202
```

### 2. 백엔드 실행

```bash
cd backend
python -m venv .venv
```

가상 환경을 활성화한 뒤 의존성을 설치합니다.

```bash
# Linux/macOS
source .venv/bin/activate

# Windows PowerShell
.venv\Scripts\Activate.ps1

pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 0.0.0.0:8080
```

초기 데모 데이터가 필요하면 마이그레이션 후 아래 명령을 사용할 수 있습니다. 이 스크립트는 기존 애플리케이션 데이터를 초기화하므로 개발용 DB에서만 실행하세요.

```bash
python seed_reset.py
```

백엔드 기본 주소는 `http://localhost:8080`, API prefix는 `/api/`입니다.

### 3. 프런트엔드 실행

현재 공용 API 모듈이 `frontend/src/lib.zip`으로 보관되어 있으므로 최초 1회 `frontend/src/lib/`에 압축을 해제해야 합니다.

```bash
cd frontend
unzip -o src/lib.zip -d src/lib
npm ci
npm run dev -- --host 0.0.0.0 --port 3000
```

Windows PowerShell에서는 압축 해제 명령을 다음과 같이 바꿀 수 있습니다.

```powershell
Expand-Archive -Path src/lib.zip -DestinationPath src/lib -Force
```

압축된 `api.js`의 API 주소는 현재 `http://127.0.0.1:8000`으로 고정되어 있습니다. 위 백엔드 실행 예시처럼 8080 포트를 쓸 경우 `frontend/src/lib/api.js`의 `baseURL`과 토큰 갱신 URL을 `http://127.0.0.1:8080`으로 맞춰야 합니다. 또는 Django를 기본 8000 포트로 실행합니다.

```bash
cd backend
python manage.py runserver
```

### 4. 환경 변수

OpenAI 기반 FAQ/리포트 기능을 사용할 때 `backend/.env`를 생성합니다.

```dotenv
OPENAI_API_KEY=your_openai_api_key
```

AWS S3를 사용하는 엣지·GPU 런타임에는 실행 환경에 맞춰 AWS 자격 증명과 버킷 설정이 필요합니다. 자격 증명 파일이나 `.env`는 커밋하지 마세요.

## ROS 2 및 로봇 암 실행

micro-ROS 설치 과정은 [`exec/README.md`](exec/README.md)에 정리되어 있습니다. ROS 2 Humble과 micro-ROS agent 설치 후 워크스페이스를 빌드합니다.

```bash
source /opt/ros/humble/setup.bash
cd robot_ws
rosdep install --from-paths src --ignore-src -r -y
colcon build --symlink-install
source install/setup.bash
```

STM32를 연결한 뒤 통합 launch를 실행합니다. `serial_device:=auto`는 STMicroelectronics VID를 가진 시리얼 장치를 탐색하며, 연결될 때까지 대기합니다.

```bash
ros2 launch compact_bringup compact.launch.py serial_device:=auto
```

필요하면 포트를 직접 지정할 수 있습니다.

```bash
ros2 launch compact_bringup compact.launch.py serial_device:=/dev/ttyACM0
ros2 run compact_teleop teleop_key
```

주요 micro-ROS 토픽은 다음과 같습니다.

- 명령 구독: `robot_arm/joint_commands`
- 상태 발행: `robot_arm/joint_states`
- 시리얼 통신: 115200 baud

## STM32 펌웨어 빌드 및 플래시

펌웨어는 `Compact_microros/`의 Makefile 프로젝트입니다. VS Code의 Cortex-Debug/Makefile Tools 또는 터미널에서 빌드할 수 있습니다.

```bash
cd Compact_microros
make
sudo apt install stlink-tools
st-flash write build/compact_robot.bin 0x08000000
```

보드, 센서, 전원 및 3D 프린팅 부품 연결은 [`exec/하드웨어연결.md`](exec/하드웨어연결.md)를 참고하세요.

## AI 모델 자산

| 경로 | 내용 |
| --- | --- |
| `ai/det/models/det_best.pt` | PyTorch 탐지 모델 |
| `ai/det/models/det_best.onnx` | ONNX 탐지 모델 |
| `ai/det/models/det_best_640.engine` | Jetson/TensorRT 엔진 |
| `ai/gpu_server/models/seg_best.pt` | GPU 세그멘테이션 모델 |

Jetson 캡처·탐지 환경은 다음 의존성 파일을 사용합니다.

```bash
cd ai/det
pip install -r docs/requirements_capture.txt
```

`requirements_capture.txt`의 PyTorch wheel은 JetPack 6, Python 3.10, aarch64용입니다. 다른 환경에서는 CUDA, JetPack, Python 버전에 맞는 PyTorch/OpenCV 빌드를 설치해야 합니다. `requirements_ros.txt`는 ROS 패키지까지 포함한 환경 기록용이며, ROS 의존성은 가능한 한 `apt`와 `rosdep`으로 설치하는 것을 권장합니다.

> 현재 `ai/`에는 모델·샘플 결과·의존성 파일만 있고 추론 실행 스크립트는 포함되어 있지 않습니다. 모델을 바로 서비스하려면 별도의 캡처/추론 엔트리포인트가 필요합니다.

## MQTT

루트의 Mosquitto 설정은 익명 접속을 허용하고 1884 포트를 사용합니다.

```bash
mosquitto -c mosquitto.conf
```

백엔드의 센서 조회 로직은 `farms/{farm_id}/sectors/{sector_id}/sensor_data` 토픽을 사용합니다. MQTT 연동 시에는 `paho-mqtt`가 필요하지만 현재 `backend/requirements.txt`에는 포함되어 있지 않으므로 별도로 설치해야 합니다.

```bash
pip install paho-mqtt
```

## 주요 API

| 구분 | 대표 endpoint |
| --- | --- |
| 인증·계정 | `/api/auth/login/`, `/api/auth/refresh/`, `/api/me/` |
| 농장·구역 | `/api/farms`, `/api/farms/{farmId}/sectors` |
| 환경 데이터 | `/api/farms/{farmId}/sectors/{sectorId}/sensor-data` |
| 로봇 | `/api/robots/{robotId}`, `/api/robots/{robotId}/actions/work` |
| 이미지 | `/api/sectors/{sectorId}/photos`, `/api/photos/{photoId}` |
| 리포트 | `/api/farms/{farmId}/reports`, `/api/reports/{reportId}` |
| 대시보드·경고 | `/api/dashboard/realtime`, `/api/logs/warn` |
| FAQ·채팅 | `/api/faqs/categories/{categoryName}`, `/api/chat/sessions/messages` |

대부분의 API는 `Authorization: Bearer <access-token>` 헤더가 필요합니다.

## Docker Compose 상태

`docker-compose.yml`에는 프런트엔드와 백엔드 서비스 정의가 있지만 현재 저장소에는 `backend/Dockerfile`이 없습니다. 따라서 아래 명령은 백엔드 이미지 빌드 단계에서 실패합니다.

```bash
docker compose up --build
```

Docker 실행을 사용하려면 `backend/Dockerfile`을 추가하고, 프런트엔드의 `src/lib.zip` 압축 해제와 실제 API 주소를 이미지 빌드 과정에 반영해야 합니다. 현재 상태에서는 위의 수동 실행 절차를 사용하세요.

## 추가 문서

- [통합 실행 환경 및 micro-ROS 설정](exec/README.md)
- [하드웨어 연결 및 조립](exec/하드웨어연결.md)
- [시연 시나리오](exec/시연시나리오.md)
- [외부 서비스 정보](exec/외부서비스정보.md)
- [OrinCar 매뉴얼](exec/OrinCar_Manual.pdf)

## 알려진 제한 사항

- 프런트엔드 API 모듈은 압축 해제와 API 주소 수정이 필요합니다.
- Docker Compose는 백엔드 Dockerfile이 추가되기 전까지 사용할 수 없습니다.
- AI 추론 모델은 포함되어 있으나 실행 스크립트는 저장소에 없습니다.
- Django 설정의 `SECRET_KEY`, `DEBUG`, 호스트 값이 개발 환경에 고정되어 있어 운영 배포 전 환경 변수 기반 설정으로 분리해야 합니다.
- MQTT 브로커가 익명 접속을 허용하므로 운영 환경에서는 인증과 TLS를 설정해야 합니다.
- 별도의 라이선스 파일이 없으므로 재사용·배포 조건은 프로젝트 관리자에게 확인해야 합니다.
