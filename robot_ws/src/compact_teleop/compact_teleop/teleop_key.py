import rclpy
from rclpy.node import Node
from std_msgs.msg import Float64MultiArray
import sys
import select
import tty
import termios

# Key codes for easier readability
KEY_UP = '\x1b[A'
KEY_DOWN = '\x1b[B'
KEY_LEFT = '\x1b[D'
KEY_RIGHT = '\x1b[C'
KEY_ESCAPE = '\x1b'
KEY_Q = 'q'

class TeleopKeyNode(Node):
    def __init__(self):
        super().__init__('teleop_key')
        self.publisher_ = self.create_publisher(Float64MultiArray, 'joint_commands', 10)
        self.timer = self.create_timer(0.1, self.publish_joint_commands) # Publish every 100ms

        self.num_joints = 10 # Assuming 10 joints (0-9)
        self.joint_values = [0.0] * self.num_joints # Initialize all joint values to 0
        self.selected_joint = 0 # Start with joint 0 selected
        self.angle_increment = 0.5 # Degrees

        self.get_logger().info(f"TeleopKeyNode started. Controlling {self.num_joints} joints.")
        self.get_logger().info("Use number keys (0-9) to select a joint.")
        self.get_logger().info("Use Up/Down arrow keys to adjust the selected joint's value by 0.5 degrees.")
        self.get_logger().info("Press 'q' or 'Esc' to quit.")
        self.print_status()

        # Setup for non-blocking keyboard input
        self.settings = termios.tcgetattr(sys.stdin)
        tty.setraw(sys.stdin.fileno())

    def print_status(self):
        status_msg = "\n"
        status_msg += "--------------------------------------\n"
        status_msg += f"Selected Joint: {self.selected_joint}\n"
        for i, val in enumerate(self.joint_values):
            status_msg += f"Joint {i}: {val:.1f} degrees {'(SELECTED)' if i == self.selected_joint else ''}\n"
        status_msg += "--------------------------------------\n"
        self.get_logger().info(status_msg)

    def get_key(self):
        # Check if there is input to be read
        if select.select([sys.stdin], [], [], 0)[0]:
            key = sys.stdin.read(1)
            if key == KEY_ESCAPE: # Escape sequence for arrow keys
                if select.select([sys.stdin], [], [], 0.1)[0]:
                    key += sys.stdin.read(2) # Read the next two characters for arrow keys
            return key
        return None

    def publish_joint_commands(self):
        msg = Float64MultiArray()
        msg.data = [float(val) for val in self.joint_values] # Convert to float explicitly
        self.publisher_.publish(msg)
        # self.get_logger().info(f"Publishing: {msg.data}")

    def run(self):
        try:
            while rclpy.ok():
                key = self.get_key()
                if key is not None:
                    if key.isdigit():
                        joint_idx = int(key)
                        if 0 <= joint_idx < self.num_joints:
                            self.selected_joint = joint_idx
                            self.get_logger().info(f"Selected Joint {self.selected_joint}")
                        else:
                            self.get_logger().warn(f"Joint {joint_idx} is out of range (0-{self.num_joints-1})")
                    elif key == KEY_UP:
                        self.joint_values[self.selected_joint] += self.angle_increment
                        self.get_logger().info(f"Joint {self.selected_joint} increased to {self.joint_values[self.selected_joint]:.1f}")
                    elif key == KEY_DOWN:
                        self.joint_values[self.selected_joint] -= self.angle_increment
                        self.get_logger().info(f"Joint {self.selected_joint} decreased to {self.joint_values[self.selected_joint]:.1f}")
                    elif key == KEY_Q or key == KEY_ESCAPE:
                        self.get_logger().info("Exiting teleop_key node.")
                        break
                    else:
                        self.get_logger().debug(f"Unhandled key: {repr(key)}")
                    self.print_status()
                rclpy.spin_once(self, timeout_sec=0.01) # Small timeout to allow key reading

        except Exception as e:
            self.get_logger().error(f"An error occurred: {e}")
        finally:
            self.restore_terminal_settings()
            self.destroy_node()
            rclpy.shutdown()

    def restore_terminal_settings(self):
        termios.tcsetattr(sys.stdin, termios.TCSADRAIN, self.settings)

def main(args=None):
    rclpy.init(args=args)
    teleop_key_node = TeleopKeyNode()
    teleop_key_node.run()

if __name__ == '__main__':
    main()
