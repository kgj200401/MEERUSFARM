import rclpy
from rclpy.node import Node
from sensor_msgs.msg import JointState
import time

class JointCommandPublisher(Node):
    def __init__(self):
        super().__init__('joint_command_publisher')
        
        # 퍼블리셔 설정
        self.publisher_ = self.create_publisher(JointState, '/robot_arm/target_joint_commands', 10)
        
        # 공통 데이터 설정
        self.joint_names = [
            'base_to_link1_joint',
            'link1_to_link2_joint',
            'link2_to_link3_joint',
            'link3_to_gripper_pitch_link_joint',
            'gripper_pitch_link_to_left_finger_link_joint'
        ]
        
        # 순차적으로 실행할 포지션 리스트
        self.positions_list = [
            [-1.7, -1.570796327, 1.570796327, 0.0, 0.0],
            [0.0, -0.5235987756, 0.5235987756, 0.0, 0.0],
            [-0.5235987756, 0.5235987756, -0.6535987756, -0.5, 1.2035987756],
            [0.5235987756, 0.5235987756, -0.6535987756, -0.5, -1.2035987756],
            [0.5235987756, 1.047197551, -0.3535987756, 0.9, -0.9035987756],
            [-0.5235987756, 1.047197551, -0.3535987756, 0.9, 0.9035987756]
        ]
        
        self.run_sequence()

    def run_sequence(self):
        msg = JointState()
        msg.name = self.joint_names

        for i, pos in enumerate(self.positions_list):
            # 타임스탬프 업데이트
            msg.header.stamp = self.get_clock().now().to_msg()
            msg.position = pos
            
            # 메시지 발행
            self.publisher_.publish(msg)
            self.get_logger().info(f'[{i+1}/{len(self.positions_list)}] 발행 중: {pos}')
            
            # 마지막 단계가 아니면 2초 대기
            if i < len(self.positions_list) - 1:
                time.sleep(2.0)
        
        self.get_logger().info('모든 동작이 완료되었습니다.')

def main(args=None):
    rclpy.init(args=args)
    node = JointCommandPublisher()
    
    # 작업이 완료되면 노드 종료
    node.destroy_node()
    rclpy.shutdown()

if __name__ == '__main__':
    main()