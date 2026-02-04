cmake_minimum_required(VERSION 3.8)
project(compact_control)

find_package(ament_python REQUIRED)

find_package(rclpy REQUIRED)

find_package(compact_msgs REQUIRED)



ament_python_install_package()
