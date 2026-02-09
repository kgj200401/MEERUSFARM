## 1.1 IDE  
vscode 1.109.0 (extention : Cortex-Debug, makefile Tools)  
STM32CubeMX 6.16.1

## 1.2 언어 버전  
python 3.12.3

## 1.3 외부 서비스  
AWS S3
## 1.4 설치 프로그램 및 OS  
우분투 22.04 LTS  
docker 29.2.1  
django 6.01  
react 19.2.0  

## 1.5 환경 설정  

```
pip install -r {프로젝트 루트폴더}/requirements.txt
```
---
* ros2 humble && micro-ros 설정법 아래 스크립트 우분투에서 실행
```
# Source the ROS 2 installation
source /opt/ros/$ROS_DISTRO/setup.bash

# Create a workspace and download the micro-ROS tools
mkdir ~/microros_ws
cd ~/microros_ws
git clone -b $ROS_DISTRO https://github.com/micro-ROS/micro_ros_setup.git src/micro_ros_setup

# Update dependencies using rosdep
sudo apt update && rosdep update
rosdep install --from-paths src --ignore-src -y

# Install pip
sudo apt-get install python3-pip

# Build micro-ROS tools and source them
colcon build
source install/local_setup.bash
echo "source ~/microros_ws/install/local_setup.bash" >> ~/.bashrc
mkdir -p ~/microros_ws/src
cd ~/microros_ws/src

git clone -b $ROS_DISTRO https://github.com/micro-ROS/micro-ROS-Agent.git

cd ~/microros_ws
rosdep update && rosdep install --from-paths src --ignore-src -y
colcon build

source install/setup.bash
```
## 1.1 IDE  
vscode 1.109.0 (extention : Cortex-Debug, makefile Tools)  
STM32CubeMX 6.16.1

## 1.2 언어 버전  
python 3.12.3

## 1.3 외부 서비스  
AWS S3
## 1.4 설치 프로그램 및 OS  
우분투 22.04 LTS  
docker 29.2.1  
django 6.01  
react 19.2.0  

## 1.5 환경 설정  

```
pip install -r {프로젝트 루트폴더}/requirements.txt
```
---
* ros2 humble && micro-ros 설정법 아래 스크립트 우분투에서 실행
```
# Source the ROS 2 installation
source /opt/ros/$ROS_DISTRO/setup.bash

# Create a workspace and download the micro-ROS tools
mkdir ~/microros_ws
cd ~/microros_ws
git clone -b $ROS_DISTRO https://github.com/micro-ROS/micro_ros_setup.git src/micro_ros_setup

# Update dependencies using rosdep
sudo apt update && rosdep update
rosdep install --from-paths src --ignore-src -y

# Install pip
sudo apt-get install python3-pip

# Build micro-ROS tools and source them
colcon build
source install/local_setup.bash
echo "source ~/microros_ws/install/local_setup.bash" >> ~/.bashrc
mkdir -p ~/microros_ws/src
cd ~/microros_ws/src

git clone -b $ROS_DISTRO https://github.com/micro-ROS/micro-ROS-Agent.git

cd ~/microros_ws
rosdep update && rosdep install --from-paths src --ignore-src -y
colcon build

source install/setup.bash
```
## 1.6 STM32 빌드 및 플래시
```
code {프로젝트 루트폴더}/Compact_microros
```
해당 경로 vscode에서 ctrl+shift+B를 통해 makefile 빌드
```
sudo apt install stlink-tools
st-flash write {프로젝트 루트폴더}/Compact_microros/build/compact_robot.bin 0x08000000
```