from launch import LaunchDescription
from launch_ros.actions import Node
from launch.actions import DeclareLaunchArgument
from launch.substitutions import LaunchConfiguration

def generate_launch_description():
    # Declare a launch argument for the serial device
    serial_device_arg = DeclareLaunchArgument(
        'serial_device',
        default_value='/dev/ttyACM0',
        description='Serial device for micro-ROS agent (e.g., /dev/ttyACM0)'
    )

    # Get the launch configuration for the serial device
    serial_device = LaunchConfiguration('serial_device')

    return LaunchDescription([
        serial_device_arg,
        Node(
            package='micro_ros_agent',
            executable='micro_ros_agent',
            name='micro_ros_agent',
            output='screen',
            arguments=['serial', '--dev', serial_device, '--baudrate 115200', '--verbose 5']
        )
    ])