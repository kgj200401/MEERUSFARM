import rclpy
from rclpy.node import Node
from sensor_msgs.msg import JointState

class JointCommandRepublisher(Node):
    def __init__(self):
        super().__init__('joint_command_republisher')
        self.get_logger().info('Joint Command Republisher Node Started')

        self.last_target_joint_commands = JointState()
        # 6개 조인트 정의 (URDF 기반) - assuming the same as homing_node for consistency
        self.joint_names = [
            "base_to_link1_joint",
            "link1_to_link2_joint",
            "link2_to_link3_joint",
            "link3_to_gripper_pitch_link_joint",
            "gripper_pitch_link_to_left_finger_link_joint",
        ]
        self.home_positions = [0.0] * len(self.joint_names)
        self.last_target_joint_commands.name = self.joint_names
        self.last_target_joint_commands.position = self.home_positions

        # Publisher for /joint_command
        self.joint_command_publisher = self.create_publisher(JointState, 'robot_arm/joint_commands', 10)
        
        # Subscriber for /target_joint_command
        self.target_joint_command_subscriber = self.create_subscription(
            JointState,
            'robot_arm/target_joint_commands',
            self.target_joint_command_callback,
            10
        )
        self.get_logger().info('Subscribing to robot_arm/target_joint_commands')
        
        # Timer to publish joint commands at 10Hz
        # 0.1 seconds interval for 10 Hz
        self.timer = self.create_timer(0.1, self.publish_joint_command) 
        self.get_logger().info('Publishing to /joint_commands at 10 Hz')

    def target_joint_command_callback(self, msg):
        self.last_target_joint_commands = msg
        # self.get_logger().info('Received target joint command')

    def publish_joint_command(self):
        if self.last_target_joint_commands is not None:
            # Update timestamp before publishing
            self.last_target_joint_commands.header.stamp = self.get_clock().now().to_msg()
            self.joint_command_publisher.publish(self.last_target_joint_commands)
            # self.get_logger().info('Published joint command')

def main(args=None):
    rclpy.init(args=args)
    joint_command_republisher_node = JointCommandRepublisher()
    
    try:
        rclpy.spin(joint_command_republisher_node)
    except KeyboardInterrupt:
        pass
    finally:
        joint_command_republisher_node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
