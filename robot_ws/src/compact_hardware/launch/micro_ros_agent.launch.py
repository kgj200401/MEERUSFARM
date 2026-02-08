import sys
import time
import os
import serial.tools.list_ports

from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, OpaqueFunction
from launch.substitutions import LaunchConfiguration
from launch_ros.actions import Node

def find_stm32_port():
    """
    연결된 시리얼 장치 중 STMicroelectronics(VID: 0x0483) 장치를 찾습니다.
    못 찾으면 None을 반환합니다.
    """
    STM32_VID = 0x0483
    try:
        ports = serial.tools.list_ports.comports()
        for port in ports:
            if port.vid == STM32_VID:
                return port.device
    except Exception as e:
        # 스캔 중 에러가 나도 죽지 않고 재시도하기 위해 None 반환
        return None
    
    return None

def launch_setup(context, *args, **kwargs):
    """
    LaunchConfiguration 값을 확인하고 노드를 실행합니다.
    'auto' 모드일 경우 장치를 찾을 때까지 대기합니다.
    """
    # 1. 사용자가 입력한 값 가져오기
    raw_input = LaunchConfiguration('serial_device').perform(context)
    user_port = raw_input.strip() if raw_input else ""

    final_port = ""

    # 2. 'auto' 모드이거나 값이 없는 경우 -> 무한 검색 루프 진입
    if user_port in ['', 'auto', 'None', 'none']:
        print("[INFO] Auto-detection mode active. Searching for STM32...")
        
        while True:
            detected_port = find_stm32_port()
            
            if detected_port:
                print(f"\n[SUCCESS] STM32 detected on port: {detected_port}")
                # Set low_latency for the detected serial port
                print(f"[INFO] Setting low_latency for {detected_port}...")
                os.system(f"sudo setserial {detected_port} low_latency")
                final_port = detected_port
                break  # 장치를 찾으면 루프 탈출
            else:
                # 못 찾았으면 1초 대기 후 재시도
                sys.stdout.write("[INFO] STM32 not found. Retrying in 1s...\r")
                sys.stdout.flush()
                time.sleep(1.0)
    else:
        # 사용자가 수동으로 경로를 입력한 경우
        final_port = user_port
        print(f"[INFO] Using manual port configuration: {final_port}")

    # 3. micro-ROS agent 노드 설정
    micro_ros_agent = Node(
        package='micro_ros_agent',
        executable='micro_ros_agent',
        name='micro_ros_agent',
        output='screen',
        arguments=[
            'serial', 
            '--dev', final_port, 
            '-b', '115200', 
            '--verbose', '5',
        ]
    )

    return [micro_ros_agent]

def generate_launch_description():
    return LaunchDescription([
        DeclareLaunchArgument(
            'serial_device',
            default_value='auto',
            description='Serial port for STM32 (e.g. /dev/ttyACM0) or "auto"'
        ),
        
        OpaqueFunction(function=launch_setup)
    ])