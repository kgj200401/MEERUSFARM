#!/usr/bin/env python3
import rclpy
from rclpy.node import Node
from geometry_msgs.msg import Pose
from sensor_msgs.msg import JointState
from compact_msgs.srv import SetPose
from ikpy.chain import Chain
from ikpy.utils import geometry
import numpy as np
import xacro
import os
from ament_index_python.packages import get_package_share_directory

class IKService(Node):
    def __init__(self):
        super().__init__('ik_service')
        
        # URDF 파일 경로 설정
        share_dir = get_package_share_directory('Compact_description')
        xacro_file = os.path.join(share_dir, 'urdf', 'Compact.xacro')
        
        # xacro 파일을 URDF로 변환하고 임시 파일로 저장
        robot_description_config = xacro.process_file(xacro_file)
        robot_urdf = robot_description_config.toxml()

        import tempfile
        import atexit

        # Create a temporary file to store the URDF content
        temp_urdf_file = tempfile.NamedTemporaryFile(mode='w', delete=False, suffix='.urdf')
        temp_urdf_file.write(robot_urdf)
        temp_urdf_file.close()

        # Ensure the temporary file is deleted on exit
        atexit.register(os.remove, temp_urdf_file.name)
        
        # ikpy 체인 생성 (임시 URDF 파일에서 로드)
        self.chain = Chain.from_urdf_file(temp_urdf_file.name, 
                                             base_elements=['base_link']
                                             )

        # 서비스 서버 생성
        self.srv = self.create_service(SetPose, 'set_pose', self.set_pose_callback)
        self.get_logger().info('IK service is ready.')

    def set_pose_callback(self, request, response):
        self.get_logger().info('Received IK request')
        
        # 목표 위치 및 방향 추출
        position = request.target_pose.position
        orientation = request.target_pose.orientation
        
        # ikpy에서 사용하기 위해 numpy 배열로 변환
        target_position = [position.x, position.y, position.z]
        
        # 쿼터니언을 회전 행렬로 변환
        target_orientation_quat = [orientation.x, orientation.y, orientation.z, orientation.w]
        
        # ikpy는 (w, x, y, z) 순서를 기대하므로 변환
        # 하지만 ikpy의 내부 geometry.transformation_matrix는 (x, y, z, w)를 사용
        # 문서를 다시 확인해야 함. 일단 (x,y,z,w)로 시도
        
        # 쿼터니언을 회전 행렬로 변환하는 ikpy 유틸리티 사용
        # ikpy의 Quaternion은 스칼라 마지막(x, y, z, w)을 가정합니다.
        # geometry_msgs/Quaternion도 (x, y, z, w)입니다.
        
        # ikpy의 inverse_kinematics는 4x4 변환 행렬을 입력으로 받습니다.
        # position과 orientation으로부터 변환 행렬 생성
        
        # ikpy.geometry.transformation_matrix 함수는 벡터와 회전 벡터를 받습니다.
        # 쿼터니언을 회전 벡터로 변환해야 합니다.
        
        # 쿼터니언을 회전 행렬로 변환하는 간단한 방법
        # scipy의 Rotation을 사용할 수 있지만, numpy로 직접 구현 가능
        q = np.array([orientation.x, orientation.y, orientation.z, orientation.w])
        
        # ikpy는 회전 벡터 또는 3x3 회전 행렬을 사용
        # 4x4 변환 행렬을 직접 만들어보자
        
        target_frame = np.eye(4)
        target_frame[:3, 3] = target_position
        
        # 쿼터니언에서 회전 행렬로
        x, y, z, w = target_orientation_quat
        xx, yy, zz = x*x, y*y, z*z
        xy, xz, yz = x*y, x*z, y*z
        wx, wy, wz = w*x, w*y, w*z
        
        rotation_matrix = np.array([
            [1-2*(yy+zz),   2*(xy-wz),   2*(xz+wy)],
            [  2*(xy+wz), 1-2*(xx+zz),   2*(yz-wx)],
            [  2*(xz-wy),   2*(yz+wx), 1-2*(xx+yy)]
        ])
        
        target_frame[:3, :3] = rotation_matrix


        # 역기구학 계산
        initial_position = [0] * len(self.chain.links)
        ik_solution = self.chain.inverse_kinematics(target_frame, initial_position=initial_position, orientation_mode="all")
        
        # 결과 메시지 생성
        joint_state = JointState()
        
        # ikpy 체인에서 활성 링크에 대한 관절 이름과 위치를 가져옵니다.
        active_links = self.chain.active_links
        joint_names = [link.joint.name for link in active_links if hasattr(link, 'joint') and link.joint.name != 'world']
        
        # ik_solution은 모든 링크에 대한 값을 포함합니다. 활성 링크에 대한 값만 필터링합니다.
        joint_positions = []
        for i, link in enumerate(self.chain.links):
            if link in active_links:
                joint_positions.append(ik_solution[i])

        # ikpy 체인은 종종 기본 링크에 대한 가상 조인트를 포함하므로 결과가 예상보다 길 수 있습니다.
        # 조인트 이름 목록의 길이와 일치하도록 위치 목록을 조정해야 합니다.
        if len(joint_positions) > len(joint_names):
            joint_positions = joint_positions[len(joint_positions)-len(joint_names):]

        joint_state.name = joint_names
        joint_state.position = joint_positions
        
        response.joint_state = joint_state
        
        self.get_logger().info(f"Calculated joint angles for joints {joint_state.name}: {joint_state.position}")
        
        return response

def main(args=None):
    rclpy.init(args=args)
    ik_service = IKService()
    rclpy.spin(ik_service)
    rclpy.shutdown()

if __name__ == '__main__':
    main()