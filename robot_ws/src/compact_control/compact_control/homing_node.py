import rclpy
from rclpy.node import Node
from sensor_msgs.msg import JointState
import time

class HomingNode(Node):
    def __init__(self):
        super().__init__('homing_node')
        self.get_logger().info('Homing Node Started')

        # 6개 조인트 정의 (URDF 기반)
        self.joint_names = [
            "base_to_link1_joint",
            "link1_to_link2_joint",
            "link2_to_link3_joint",
            "link3_to_gripper_pitch_link_joint",
            "gripper_pitch_link_to_left_finger_link_joint",
        ]
        #right는 미믹으로 따라함
        self.home_positions = [-1.7, -1.570796327, 1.570796327, 0.0, 0.0]

        self.joint_command_publisher = self.create_publisher(JointState, 'robot_arm/target_joint_commands', 10)

    def run_homing(self):
        # 구독자가 나타날 때까지 대기
        self.get_logger().info('Waiting for subscribers on /target_joint_commands...')
        while rclpy.ok():
            if self.joint_command_publisher.get_subscription_count() > 0:
                self.get_logger().info('Subscriber detected! Publishing home position.')
                break
            time.sleep(0.5)

        # 메시지 생성 및 발행
        msg = JointState()
        msg.header.stamp = self.get_clock().now().to_msg()
        msg.name = self.joint_names
        msg.position = self.home_positions
        
        self.joint_command_publisher.publish(msg)
        self.get_logger().info(f"Published home position: {self.home_positions}")
        # 발행 후 메시지가 네트워크에 전달될 시간을 잠시 줌
        time.sleep(1.0)

def main(args=None):
    rclpy.init(args=args)
    homing_node = HomingNode()
    
    try:
        homing_node.run_homing()
    except Exception as e:
        print(f"Error during homing: {e}")
    finally:
        homing_node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()