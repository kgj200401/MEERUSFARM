import rclpy
from rclpy.node import Node
from sensor_msgs.msg import JointState

class JointCommandListener(Node):
    def __init__(self):
        super().__init__('joint_command_listener')
        self.subscription = self.create_subscription(
            JointState,
            'robot_arm/joint_commands',
            self.joint_command_callback,
            10
        )
        self.get_logger().info('Joint Command Listener Node Started, subscribing to robot_arm/joint_commands')

    def joint_command_callback(self, msg):
        self.get_logger().info(f'''Received JointState message:
  Header: {msg.header.stamp}
  Joint Names: {msg.name}
  Positions: {msg.position}''')

def main(args=None):
    rclpy.init(args=args)
    joint_command_listener = JointCommandListener()
    rclpy.spin(joint_command_listener)
    joint_command_listener.destroy_node()
    rclpy.shutdown()

if __name__ == '__main__':
    main()
