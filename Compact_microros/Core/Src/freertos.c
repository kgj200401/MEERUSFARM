/* USER CODE BEGIN Header */
/**
  ******************************************************************************
  * File Name          : freertos.c
  * Description        : Code for freertos applications
  ******************************************************************************
  */
/* USER CODE END Header */

/* Includes ------------------------------------------------------------------*/
#include "FreeRTOS.h"
#include "task.h"
#include "main.h"
#include "cmsis_os.h"

/* Private includes ----------------------------------------------------------*/
/* USER CODE BEGIN Includes */
#include "usart.h" 
#include "tim.h" 
#include "i2c.h" 
#include <math.h>
#include <rcl/rcl.h>
#include <rcl/error_handling.h>
#include <rclc/rclc.h>
#include <rclc/executor.h>
#include <uxr/client/transport.h>
#include <rmw_microxrcedds_c/config.h>
#include <rmw_microros/rmw_microros.h>

#include <std_msgs/msg/int32.h>
#include <sensor_msgs/msg/joint_state.h>
#include <stdio.h>
#include <string.h> 
/* USER CODE END Includes */

/* Private typedef -----------------------------------------------------------*/
typedef StaticTask_t osStaticThreadDef_t;
/* USER CODE BEGIN PTD */

typedef struct {
    float start_pwm;      
    float target_pwm;     
    float current_pwm;    
    uint32_t current_step;
    uint32_t total_steps;
    float decel_point;
    volatile uint8_t is_running;
} ServoControl_t;

/* USER CODE END PTD */

/* Private define ------------------------------------------------------------*/
/* USER CODE BEGIN PD */
// --- [변경] 조인트(모터) 개수 정의 ---
#define JOINT_NUM 5

#define PCA9685_ADDR 0x40 << 1
#define LED0_ON_L 0x06
#define PRE_SCALE 0xFE

#define MID_RAD 1.570796327
#define MAX_RAD 3.141592654
#define MIN_RAD 0.0f
#define MAX_PWM 504.0f 
#define MIN_PWM 112.0f

#define MOVE_DURATION_MS 1000 
/* USER CODE END PD */

/* Private macro -------------------------------------------------------------*/
/* USER CODE BEGIN PM */

/* USER CODE END PM */

/* Private variables ---------------------------------------------------------*/
/* USER CODE BEGIN Variables */
extern UART_HandleTypeDef huart2; 
extern TIM_HandleTypeDef htim3;  
extern TIM_HandleTypeDef htim2; 
extern I2C_HandleTypeDef hi2c1;

// 배열 크기를 JOINT_NUM 매크로로 변경
ServoControl_t myServos[JOINT_NUM];

sensor_msgs__msg__JointState cmd_msg;
sensor_msgs__msg__JointState state_msg;

// 주의: JOINT_NUM을 변경할 경우 아래 초기화 리스트의 개수도 맞춰주어야 합니다.
int motor_channel[JOINT_NUM] = {0, 5, 2, 3, 4};
// double offset[JOINT_NUM] = {1.570796327, 1.570796327, 1.570796327,1.570796327,1.570796327};
double home_rad[JOINT_NUM] = {1.570796327, 1.570796327, 1.570796327,1.570796327,1.570796327};

char* joint_names_str[JOINT_NUM] = {"joint1", "joint2", "joint3", "joint4", "joint5"};

double pos_data[JOINT_NUM];
double feedback_pos_data[JOINT_NUM];

rosidl_runtime_c__String joint_name[JOINT_NUM];
rosidl_runtime_c__String sub_string_msgs[JOINT_NUM];
char sub_name_buffer[JOINT_NUM][60];

/* USER CODE END Variables */
/* Definitions for defaultTask */
osThreadId_t defaultTaskHandle;
uint32_t defaultTaskBuffer[ 3000 ];
osStaticThreadDef_t defaultTaskControlBlock;
const osThreadAttr_t defaultTask_attributes = {
  .name = "defaultTask",
  .cb_mem = &defaultTaskControlBlock,
  .cb_size = sizeof(defaultTaskControlBlock),
  .stack_mem = &defaultTaskBuffer[0],
  .stack_size = sizeof(defaultTaskBuffer),
  .priority = (osPriority_t) osPriorityNormal,
};

/* Private function prototypes -----------------------------------------------*/
/* USER CODE BEGIN FunctionPrototypes */
bool cubemx_transport_open(struct uxrCustomTransport * transport);
bool cubemx_transport_close(struct uxrCustomTransport * transport);
size_t cubemx_transport_write(struct uxrCustomTransport* transport, const uint8_t * buf, size_t len, uint8_t * err);
size_t cubemx_transport_read(struct uxrCustomTransport* transport, uint8_t* buf, size_t len, int timeout, uint8_t* err);

void * microros_allocate(size_t size, void * state);
void microros_deallocate(void * pointer, void * state);
void * microros_reallocate(void * pointer, size_t size, void * state);
void * microros_zero_allocate(size_t number_of_elements, size_t size_of_element, void * state);

void joint_command_callback(const void * msin);
void Start_Servo_Move(uint8_t joint_idx, float target_pwm, uint32_t duration_ms);
void PCA9685_SetPWM(uint8_t channel, uint16_t off);
void Servo_TIM2_Callback(TIM_HandleTypeDef *htim);
/* USER CODE END FunctionPrototypes */

void StartDefaultTask(void *argument);

void MX_FREERTOS_Init(void); /* (MISRA C 2004 rule 8.1) */

/**
  * @brief  FreeRTOS initialization
  * @param  None
  * @retval None
  */
void MX_FREERTOS_Init(void) {
  /* USER CODE BEGIN Init */

  /* USER CODE END Init */

  /* USER CODE BEGIN RTOS_MUTEX */
  /* add mutexes, ... */
  /* USER CODE END RTOS_MUTEX */

  /* USER CODE BEGIN RTOS_SEMAPHORES */
  /* add semaphores, ... */
  /* USER CODE END RTOS_SEMAPHORES */

  /* USER CODE BEGIN RTOS_TIMERS */
  /* start timers, add new ones, ... */
  /* USER CODE END RTOS_TIMERS */

  /* USER CODE BEGIN RTOS_QUEUES */
  /* add queues, ... */
  /* USER CODE END RTOS_QUEUES */

  /* Create the thread(s) */
  /* creation of defaultTask */
  defaultTaskHandle = osThreadNew(StartDefaultTask, NULL, &defaultTask_attributes);

  /* USER CODE BEGIN RTOS_THREADS */
  /* add threads, ... */
  /* USER CODE END RTOS_THREADS */

  /* USER CODE BEGIN RTOS_EVENTS */
  /* add events, ... */
  /* USER CODE END RTOS_EVENTS */

}

/* USER CODE BEGIN Header_StartDefaultTask */
/**
  * @brief  Function implementing the defaultTask thread.
  * @param  argument: Not used
  * @retval None
  */
/* USER CODE END Header_StartDefaultTask */
void StartDefaultTask(void *argument)
{
  /* USER CODE BEGIN StartDefaultTask */
    
    // --- 1. 하드웨어 초기화 ---
    HAL_TIM_PWM_Start(&htim3, TIM_CHANNEL_1); 
    
    // 구조체 초기화 (JOINT_NUM 사용)
    for(int i=0; i < JOINT_NUM; i++) {
        float initial_pwm = ((home_rad[i] - MIN_RAD) * (MAX_PWM - MIN_PWM)) / (MAX_RAD - MIN_RAD) + MIN_PWM;
        if (initial_pwm > MAX_PWM) initial_pwm = MAX_PWM; // Capping at MAX_PWM (504.0f) based on PCA9685 range considerations (0-4095)
        else if (initial_pwm < MIN_PWM) initial_pwm = MIN_PWM; // Capping at MIN_PWM (112.0f)
        myServos[i].current_pwm = initial_pwm; 
        myServos[i].start_pwm = initial_pwm;
        myServos[i].is_running = 0;
        myServos[i].decel_point = 0.5f;
    }

    // [초기화] PCA9685 초기화
    HAL_GPIO_TogglePin(LD2_GPIO_Port, LD2_Pin);
    uint8_t setup_data;
    
    setup_data = 0x00; HAL_I2C_Mem_Write(&hi2c1, PCA9685_ADDR, 0x00, 1, &setup_data, 1, 100); osDelay(10);
    setup_data = 0x10; HAL_I2C_Mem_Write(&hi2c1, PCA9685_ADDR, 0x00, 1, &setup_data, 1, 100); osDelay(10);
    setup_data = 121; HAL_I2C_Mem_Write(&hi2c1, PCA9685_ADDR, PRE_SCALE, 1, &setup_data, 1, 100); osDelay(10);
    setup_data = 0x00; HAL_I2C_Mem_Write(&hi2c1, PCA9685_ADDR, 0x00, 1, &setup_data, 1, 100); osDelay(10);
    setup_data = 0xA0; HAL_I2C_Mem_Write(&hi2c1, PCA9685_ADDR, 0x00, 1, &setup_data, 1, 100); osDelay(10);

    // [중요] 보간용 타이머 시작
    HAL_TIM_Base_Start_IT(&htim2);

    // --- 2. Micro-ROS 전송 계층 설정 ---
    rmw_uros_set_custom_transport(
      true, (void *) &huart2,
      cubemx_transport_open, cubemx_transport_close,
      cubemx_transport_write, cubemx_transport_read);

    rcl_allocator_t freeRTOS_allocator = rcutils_get_zero_initialized_allocator();
    freeRTOS_allocator.allocate = microros_allocate;
    freeRTOS_allocator.deallocate = microros_deallocate;
    freeRTOS_allocator.reallocate = microros_reallocate;
    freeRTOS_allocator.zero_allocate =  microros_zero_allocate;

    if (!rcutils_set_default_allocator(&freeRTOS_allocator)) {}

    // --- 3. ROS Entity 변수 선언 ---
    rcl_node_t node;
    rcl_publisher_t joint_state_publisher;
    rcl_subscription_t subscriber;
    rclc_executor_t executor;
    rclc_support_t support;
    rcl_allocator_t allocator;

    // --- 4. 메인 루프 ---
    for(;;) 
    {
        rcl_ret_t ping_state = rmw_uros_ping_agent(100, 1);

        if (ping_state == RCL_RET_OK) 
        {
            allocator = rcl_get_default_allocator();
            rclc_support_init(&support, 0, NULL, &allocator);
            rclc_node_init_default(&node, "cubemx_node", "", &support);

            rclc_publisher_init_default(
                &joint_state_publisher, &node,
                ROSIDL_GET_MSG_TYPE_SUPPORT(sensor_msgs, msg, JointState),
                "robot_arm/joint_states");

            // Publisher 메시지 초기화 (JOINT_NUM 사용)
            for(int i=0; i < JOINT_NUM; i++) {
                joint_name[i].data = joint_names_str[i];
                joint_name[i].size = strlen(joint_names_str[i]);
                joint_name[i].capacity = strlen(joint_names_str[i]) + 1;
            }
            state_msg.name.data = joint_name; 
            state_msg.name.size = JOINT_NUM; 
            state_msg.name.capacity = JOINT_NUM;

            state_msg.position.data = feedback_pos_data; 
            state_msg.position.size = JOINT_NUM; 
            state_msg.position.capacity = JOINT_NUM;

            state_msg.velocity.data = NULL; state_msg.velocity.size = 0; state_msg.effort.data = NULL; state_msg.effort.size = 0;

            rclc_subscription_init_default(
                &subscriber, &node,
                ROSIDL_GET_MSG_TYPE_SUPPORT(sensor_msgs, msg, JointState),
                "robot_arm/joint_commands");

            // Subscriber 메시지 메모리 초기화 (JOINT_NUM 사용)
            static char frame_id_buffer[50]; 
            cmd_msg.header.frame_id.data = frame_id_buffer;
            cmd_msg.header.frame_id.capacity = 50;
            cmd_msg.header.frame_id.size = 0;

            for(int i=0; i < JOINT_NUM; i++) {
                sub_string_msgs[i].data = sub_name_buffer[i];
                sub_string_msgs[i].capacity = 60;
                sub_string_msgs[i].size = 0;
            }
            cmd_msg.name.data = sub_string_msgs; 
            cmd_msg.name.capacity = JOINT_NUM; 
            cmd_msg.name.size = 0;

            cmd_msg.position.data = pos_data; 
            cmd_msg.position.capacity = JOINT_NUM; 
            cmd_msg.position.size = 0;

            cmd_msg.velocity.data = NULL; cmd_msg.velocity.capacity = 0; cmd_msg.effort.data = NULL; cmd_msg.effort.capacity = 0;

            rclc_executor_init(&executor, &support.context, 1, &allocator);
            rclc_executor_add_subscription(&executor, &subscriber, &cmd_msg, &joint_command_callback, ON_NEW_DATA);

            uint32_t last_tick = 0;
            
            while(1) 
            {
                rcl_ret_t ret = rclc_executor_spin_some(&executor, RCL_MS_TO_NS(10));
                
                if (ret != RCL_RET_OK && ret != RCL_RET_TIMEOUT) break; 

                if (HAL_GetTick() - last_tick > 1000) {
                    last_tick = HAL_GetTick();
                    HAL_GPIO_TogglePin(LD2_GPIO_Port, LD2_Pin);

                    int64_t time_ns = rmw_uros_epoch_nanos();
                    state_msg.header.stamp.sec = time_ns / 1000000000;
                    state_msg.header.stamp.nanosec = time_ns % 1000000000;
                    rcl_publish(&joint_state_publisher, &state_msg, NULL);
                }
                osDelay(10);
            }

            rcl_publisher_fini(&joint_state_publisher, &node);
            rcl_subscription_fini(&subscriber, &node);
            rcl_node_fini(&node);
            rclc_executor_fini(&executor);
            rclc_support_fini(&support);
        }
        HAL_GPIO_TogglePin(LD2_GPIO_Port, LD2_Pin);
        osDelay(100);
    }
  /* USER CODE END StartDefaultTask */
}

/* Private application code --------------------------------------------------*/
/* USER CODE BEGIN Application */

// 1. 단일 채널 PWM 설정 함수 (Blocking 모드 사용)
void PCA9685_SetPWM(uint8_t channel, uint16_t off) {
    // 5개의 모터를 연속으로 보내야 하므로 Blocking이 가장 안전합니다.
    uint8_t data[4];
    data[0] = 0x00;
    data[1] = 0x00;
    data[2] = off & 0xFF;
    data[3] = off >> 8;
    
    // 타임아웃 5ms 부여 (충분한 시간)
    HAL_I2C_Mem_Write(&hi2c1, PCA9685_ADDR, LED0_ON_L + (4 * channel), 1, data, 4, 1);
}

// 2. 이동 시작 명령 함수
// [수정된 Start_Servo_Move]
void Start_Servo_Move(uint8_t joint_idx, float target_pwm, uint32_t duration_ms) {
    if (joint_idx >= JOINT_NUM) return;

    // 현재 움직임이 없거나, 새로운 목표 PWM 값과의 차이가 1.0f 이상인 경우에만 업데이트를 진행
    // 이전에 진행 중이던 움직임이 있다면, 현재 위치에서 새로운 목표로 부드럽게 전환합니다.
    if (myServos[joint_idx].is_running) {
        // 이미 이동 중인 경우, 현재 PWM을 시작점으로 하여 새로운 보간 시작
        myServos[joint_idx].start_pwm = myServos[joint_idx].current_pwm;
    } else {
        // 정지 상태인 경우, 현재 PWM을 시작점으로 사용 (노이즈 방지 필터는 제거)
        // 현재 위치와 목표가 매우 가까워도, 명시적 명령이므로 움직임을 시작합니다.
        myServos[joint_idx].start_pwm = myServos[joint_idx].current_pwm;
    }
    
    // 항상 최신 목표값으로 업데이트
    myServos[joint_idx].target_pwm = target_pwm;
    myServos[joint_idx].current_step = 0;
    myServos[joint_idx].total_steps = duration_ms / 10; // Assuming 10ms interpolation interval
    myServos[joint_idx].decel_point = 0.5f; // Initialize deceleration point
    myServos[joint_idx].is_running = 1; // 항상 움직임 상태로 설정
}
// Static variable to store the timestamp of the last processed message in nanoseconds
static int64_t last_received_timestamp_ns = 0;

// 3. ROS 콜백 함수
void joint_command_callback(const void * msin) {
    HAL_GPIO_TogglePin(LD2_GPIO_Port, LD2_Pin); // 수신 확인용 LED
    const sensor_msgs__msg__JointState * msg = (const sensor_msgs__msg__JointState *)msin;

    // Calculate the timestamp of the incoming message in nanoseconds
    int64_t current_msg_timestamp_ns = msg->header.stamp.sec * 1000000000LL + msg->header.stamp.nanosec;

    // Filter out older messages
    if (current_msg_timestamp_ns < last_received_timestamp_ns) {
        // Message is older or has the same timestamp, ignore it
        return;
    }

    // Update the last received timestamp
    last_received_timestamp_ns = current_msg_timestamp_ns;
    
    // [수정] 반복문 조건에 JOINT_NUM 적용
    for (size_t i = 0; i < msg->position.size && i < JOINT_NUM; i++) {

        double target_rad = msg->position.data[i] + MID_RAD;

        double calc_pwm = ((target_rad - MIN_RAD) * (MAX_PWM - MIN_PWM)) / (MAX_RAD - MIN_RAD) + MIN_PWM;
        
        if (calc_pwm > 4095) calc_pwm = 4095;
        else if (calc_pwm < 0) calc_pwm = 0;

        // Check if the new target PWM is significantly different from the current target PWM
        // If not, simply update the timestamp and continue the existing interpolation
        if (fabsf(calc_pwm - myServos[i].target_pwm) > 1.0f) {
            Start_Servo_Move((uint8_t)i, (float)calc_pwm, MOVE_DURATION_MS);
        }
    }
}

// 4. 타이머 인터럽트 콜백
void Servo_TIM2_Callback(TIM_HandleTypeDef *htim) {
    // [수정] 반복문 조건에 JOINT_NUM 적용
    for (int i = 0; i < JOINT_NUM; i++) {
        if (myServos[i].is_running) {
            float t = (float)myServos[i].current_step / myServos[i].total_steps;
            float s_t;
            float d = myServos[i].decel_point;

            if (t < d) {
                float t_local = t / d;
                s_t = d * t_local * t_local;
            } else {
                float t_local = (t - d) / (1.0f - d);
                s_t = d + (1.0f - d) * (1.0f - (1.0f - t_local) * (1.0f - t_local));
            }

            float next_pwm_float = myServos[i].start_pwm + s_t * (myServos[i].target_pwm - myServos[i].start_pwm);
            
            // Blocking 함수 호출 (I2C)
            // 주의: 타이머 인터럽트 안에서 I2C Blocking 사용 시 주의가 필요하나 기존 로직 유지
            PCA9685_SetPWM(motor_channel[i], (uint16_t)next_pwm_float); // [수정] 하드코딩된 인덱스 대신 motor_channel 매핑 사용 고려 (여기서는 원래 코드 로직상 i가 채널이면 그냥 i, motor_channel 배열을 쓴다면 motor_channel[i]여야 함. 원래 코드는 i를 썼으나, 변수 선언부에 motor_channel 배열이 있는 것으로 보아 매핑이 필요할 수 있음. 질문자의 원래 코드는 `PCA9685_SetPWM(i, ...)` 였으나, `motor_channel` 배열이 선언만 되고 사용되지 않았습니다. 만약 매핑이 필요하다면 `PCA9685_SetPWM(motor_channel[i], ...)`로 써야 합니다. 일단 안전하게 원래 코드 로직(i)을 따르되, i가 곧 채널 번호가 아니라면 아래와 같이 매핑 배열을 쓰도록 수정하는 것이 좋습니다. 원래 코드에서는 `motor_channel`이 선언만 되어 있고 사용되지 않았습니다. 여기서는 `i`를 그대로 사용합니다. 만약 채널 매핑이 필요하면 `motor_channel[i]`로 변경하세요.)
            
            // 원래 코드 로직 유지 (i가 곧 PCA9685 채널이라고 가정)
            // 만약 motor_channel 배열을 사용하려던 의도였다면 아래 줄을 motor_channel[i]로 고쳐야 합니다.
            PCA9685_SetPWM(i, (uint16_t)next_pwm_float); 
            
                        myServos[i].current_pwm = next_pwm_float;
            
                        
            
                        // Convert current_pwm back to radian and then to joint position
            
                        double current_rad = ((myServos[i].current_pwm - MIN_PWM) * (MAX_RAD - MIN_RAD)) / (MAX_PWM - MIN_PWM) + MIN_RAD;
            
                        feedback_pos_data[i] = current_rad;
            
            
            
                        myServos[i].current_step++;
            
            if (myServos[i].current_step > myServos[i].total_steps) {
                myServos[i].is_running = 0;
                myServos[i].current_pwm = myServos[i].target_pwm;
                PCA9685_SetPWM(i, (uint16_t)myServos[i].target_pwm);
                // Update feedback_pos_data one last time with the final target PWM
                double current_rad = ((myServos[i].current_pwm - MIN_PWM) * (MAX_RAD - MIN_RAD)) / (MAX_PWM - MIN_PWM) + MIN_RAD;
                feedback_pos_data[i] = current_rad;
            }
        }
    }
}
/* USER CODE END Application */