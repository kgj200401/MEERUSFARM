from launch import LaunchDescription
from launch_ros.actions import Node

def generate_launch_description():
    return LaunchDescription([
        Node(
            package='micro_ros_agent',
            executable='micro_ros_agent',
            name='micro_ros_agent',
            output='screen',
            # STM32가 연결된 USB 포트를 지정합니다. (예: /dev/ttyACM0, /dev/ttyUSB0)
            arguments=['serial', '--dev', '/dev/ttyACM0']
        )
    ])