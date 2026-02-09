from setuptools import find_packages, setup

package_name = 'compact_control'

setup(
    name=package_name,
    version='0.0.0',
    packages=find_packages(exclude=['test']),
    data_files=[
        ('share/ament_index/resource_index/packages',
            ['resource/' + package_name]),
        ('share/' + package_name, ['package.xml']),
    ],
    install_requires=['setuptools'],
    zip_safe=True,
    maintainer='ssafy',
    maintainer_email='iyi7028@gmail.com',
    description='TODO: Package description',
    license='TODO: License declaration',
    tests_require=['pytest'],
    entry_points={
        'console_scripts': [
            'ik_service = compact_control.ik_service:main',
            'homing_node = compact_control.homing_node:main',
            'joint_command_listener = compact_control.joint_command_listener:main',
            'joint_command_republisher = compact_control.joint_command_republisher_node:main',
        ],
    },
)
