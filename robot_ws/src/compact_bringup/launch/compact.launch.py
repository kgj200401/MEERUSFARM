from launch import LaunchDescription
from launch.actions import IncludeLaunchDescription, DeclareLaunchArgument
from launch.launch_description_sources import PythonLaunchDescriptionSource
from launch_ros.actions import Node
from ament_index_python.packages import get_package_share_directory
import os
from launch.substitutions import LaunchConfiguration

def generate_launch_description():
    ld = LaunchDescription()

    # Declare a launch argument for the serial device, with a default value
    serial_device_arg = DeclareLaunchArgument(
        'serial_device',
        default_value='/dev/ttyACM0',
        description='Serial device for micro-ROS agent (e.g., /dev/ttyACM0)'
    )
    ld.add_action(serial_device_arg)

    # Include the robot description launch file
    compact_description_dir = get_package_share_directory('compact_description')
    display_launch = IncludeLaunchDescription(
        PythonLaunchDescriptionSource(
            os.path.join(compact_description_dir, 'launch', 'display.launch.py')
        )
    )
    ld.add_action(display_launch)

    # Include the micro-ROS agent launch file, passing the serial_device argument
    compact_hardware_dir = get_package_share_directory('compact_hardware')
    micro_ros_agent_launch = IncludeLaunchDescription(
        PythonLaunchDescriptionSource(
            os.path.join(compact_hardware_dir, 'launch', 'micro_ros_agent.launch.py')
        ),
        launch_arguments={
            'serial_device': LaunchConfiguration('serial_device')
        }.items()
    )
    ld.add_action(micro_ros_agent_launch)

    # Start the ik_service node
    ik_service_node = Node(
        package='compact_control',
        executable='ik_service',
        name='ik_service'
    )
    ld.add_action(ik_service_node)

    # Start the homing node
    homing_node = Node(
        package='compact_control',
        executable='homing_node',
        name='homing_node',
        output='screen'
    )
    ld.add_action(homing_node)

    # Start the joint_command_listener node
    joint_command_listener_node = Node(
        package='compact_control',
        executable='joint_command_listener',
        name='joint_command_listener',
        output='screen'
    )
    ld.add_action(joint_command_listener_node)

    return ld
