/* USER CODE BEGIN Header */
/**
  ******************************************************************************
  * File Name          : freertos.c
  * Description        : Code for freertos applications
  ******************************************************************************
  * @attention
  *
  * Copyright (c) 2026 STMicroelectronics.
  * All rights reserved.
  *
  * This software is licensed under terms that can be found in the LICENSE file
  * in the root directory of this software component.
  * If no LICENSE file comes with this software, it is provided AS-IS.
  *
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

/* USER CODE END PTD */

/* Private define ------------------------------------------------------------*/
/* USER CODE BEGIN PD */
// PCA9685 I2C 주소 (기본값 0x40, LSB 고려 시 0x80)
#define PCA9685_ADDR 0x40 << 1
#define LED0_ON_L 0x06

// 로봇 팔 제어 상수
#define MAX_RAD 3.080233422
#define MIN_RAD 0.07363107782
#define MAX_PWM 504
#define MIN_PWM 112
/* USER CODE END PD */

/* Private macro -------------------------------------------------------------*/
/* USER CODE BEGIN PM */

/* USER CODE END PM */

/* Private variables ---------------------------------------------------------*/
/* USER CODE BEGIN Variables */
extern UART_HandleTypeDef huart2; 
extern TIM_HandleTypeDef htim3;  
extern I2C_HandleTypeDef hi2c1;

// 메시지 변수 선언
sensor_msgs__msg__JointState cmd_msg; // 수신용 (구독)
sensor_msgs__msg__JointState state_msg; // 송신용 (발행)

// 배열 메모리 공간 확보 (관절 5개 기준)
double offset[] = {3.080233422, 0.07363107782, 3.080233422, 1.570796327, 1.570796327};
double pos_data[5];          // 수신 데이터 버퍼
double feedback_pos_data[5]; // 송신 데이터 버퍼 (현재는 수신값 에코)

// 문자열 관리를 위한 버퍼
rosidl_runtime_c__String joint_name[5];
char* joint_names_str[] = {"joint1", "joint2", "joint3", "joint4", "joint5"};

// Subscriber 수신 시 문자열 저장을 위한 안전 장치
rosidl_runtime_c__String sub_string_msgs[5];
char sub_name_buffer[5][60];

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
    
    // PCA9685 초기화 (사용자 코드 반영)
    HAL_GPIO_TogglePin(LD2_GPIO_Port, LD2_Pin);
    uint8_t setup_data;

    // MODE1 레지스터를 0x00으로 설정하여 Sleep 해제
    setup_data = 0x00;
    HAL_I2C_Mem_Write(&hi2c1, PCA9685_ADDR, 0x00, 1, &setup_data, 1, 10);
    osDelay(10);

    // 주파수 설정을 위해 잠시 Sleep 모드 진입 (PRE_SCALE 설정용)
    setup_data = 0x10; // SLEEP bit ON
    HAL_I2C_Mem_Write(&hi2c1, PCA9685_ADDR, 0x00, 1, &setup_data, 1, 10);

    // 50Hz 설정을 위한 Prescale 값 (25MHz 오실레이터 기준 약 121)
    setup_data = 121;
    HAL_I2C_Mem_Write(&hi2c1, PCA9685_ADDR, 0xFE, 1, &setup_data, 1, 10);

    // 다시 Normal 모드로 복귀
    setup_data = 0x00;
    HAL_I2C_Mem_Write(&hi2c1, PCA9685_ADDR, 0x00, 1, &setup_data, 1, 10);
    osDelay(10);

    // AI 모드(Auto-Increment) 활성화
    setup_data = 0xA0;
    HAL_I2C_Mem_Write(&hi2c1, PCA9685_ADDR, 0x00, 1, &setup_data, 1, 10);


    // --- 2. Micro-ROS 전송 계층 설정 (한 번만 실행) ---
    rmw_uros_set_custom_transport(
      true,
      (void *) &huart2,
      cubemx_transport_open,
      cubemx_transport_close,
      cubemx_transport_write,
      cubemx_transport_read);

    rcl_allocator_t freeRTOS_allocator = rcutils_get_zero_initialized_allocator();
    freeRTOS_allocator.allocate = microros_allocate;
    freeRTOS_allocator.deallocate = microros_deallocate;
    freeRTOS_allocator.reallocate = microros_reallocate;
    freeRTOS_allocator.zero_allocate =  microros_zero_allocate;

    if (!rcutils_set_default_allocator(&freeRTOS_allocator)) {
        // printf("Error on default allocators\n"); 
    }

    // --- 3. ROS Entity 변수 선언 ---
    rcl_node_t node;
    rcl_publisher_t joint_state_publisher;
    rcl_subscription_t subscriber;
    rclc_executor_t executor;
    rclc_support_t support;
    rcl_allocator_t allocator;

    // --- 4. 메인 루프 (재연결 로직 포함) ---
    for(;;) 
    {
        // Agent와 연결 시도 (Ping)
        // 연결될 때까지 여기서 대기합니다.
        rcl_ret_t ping_state = rmw_uros_ping_agent(100, 1);

        if (ping_state == RCL_RET_OK) 
        {
            // 연결 성공 시 LED 켜짐 상태 유지 등 표시 가능
            allocator = rcl_get_default_allocator();

            // Init options
            rclc_support_init(&support, 0, NULL, &allocator);

            // Create node
            rclc_node_init_default(&node, "cubemx_node", "", &support);

            // --- Publisher 설정 (/joint_states) ---
            rclc_publisher_init_default(
                &joint_state_publisher,
                &node,
                ROSIDL_GET_MSG_TYPE_SUPPORT(sensor_msgs, msg, JointState),
                "/joint_states");

            // Publisher 메시지 메모리 초기화
            for(int i=0; i<5; i++) {
                joint_name[i].data = joint_names_str[i];
                joint_name[i].size = strlen(joint_names_str[i]);
                joint_name[i].capacity = strlen(joint_names_str[i]) + 1;
            }
            state_msg.name.data = joint_name;
            state_msg.name.capacity = 5;
            state_msg.name.size = 5; 

            state_msg.position.data = feedback_pos_data; 
            state_msg.position.capacity = 5;
            state_msg.position.size = 5;

            // 사용하지 않는 필드 초기화
            state_msg.velocity.data = NULL; state_msg.velocity.capacity = 0; state_msg.velocity.size = 0;
            state_msg.effort.data = NULL; state_msg.effort.capacity = 0; state_msg.effort.size = 0;


            // --- Subscriber 설정 (/joint_commands) ---
            rclc_subscription_init_default(
                &subscriber, &node,
                ROSIDL_GET_MSG_TYPE_SUPPORT(sensor_msgs, msg, JointState),
                "/joint_commands");

            // [수정된 부분] Subscriber 메시지 메모리 초기화
            // 구조체 배열의 각 요소를 우리가 만든 버퍼와 연결해줍니다.
            for(int i=0; i<5; i++) {
                sub_string_msgs[i].data = sub_name_buffer[i]; // 실제 저장될 공간 연결
                sub_string_msgs[i].capacity = 60;             // 버퍼 크기(60) 알려줌
                sub_string_msgs[i].size = 0;                  // 현재 길이는 0
            }
            
            cmd_msg.name.data = sub_string_msgs; 
            cmd_msg.name.capacity = 5; 
            cmd_msg.name.size = 0;

            cmd_msg.position.data = pos_data;
            cmd_msg.position.capacity = 5;
            cmd_msg.position.size = 0;

            cmd_msg.velocity.data = NULL; cmd_msg.velocity.capacity = 0;
            cmd_msg.effort.data = NULL; cmd_msg.effort.capacity = 0;


            // --- Executor 설정 ---
            rclc_executor_init(&executor, &support.context, 1, &allocator);
            rclc_executor_add_subscription(
                &executor, &subscriber, &cmd_msg, 
                &joint_command_callback, ON_NEW_DATA);


            // --- 통신 실행 루프 ---
            uint32_t last_tick = 0;
            
            while(1) 
            {
                // Executor 실행 (데이터 수신 및 콜백 처리)
                rcl_ret_t ret = rclc_executor_spin_some(&executor, RCL_MS_TO_NS(10));

                // 통신 에러 발생 시 루프 탈출 -> 재연결 시도
                if (ret != RCL_RET_OK && ret != RCL_RET_TIMEOUT) {
                    break; 
                }

                // 1초마다 Joint State 발행 및 LED 토글
                if (HAL_GetTick() - last_tick > 1000) {
                    last_tick = HAL_GetTick();
                    HAL_GPIO_TogglePin(LD2_GPIO_Port, LD2_Pin);

                    // 시간 업데이트
                    int64_t time_ns = rmw_uros_epoch_nanos();
                    state_msg.header.stamp.sec = time_ns / 1000000000;
                    state_msg.header.stamp.nanosec = time_ns % 1000000000;

                    // 메시지 발행
                    rcl_publish(&joint_state_publisher, &state_msg, NULL);
                }
                osDelay(10);
            }

            // --- 정리 (Clean up) ---
            // 루프를 빠져나왔다는 것은 에러가 발생했다는 의미이므로 리소스를 정리합니다.
            rcl_publisher_fini(&joint_state_publisher, &node);
            rcl_subscription_fini(&subscriber, &node);
            rcl_node_fini(&node);
            rclc_executor_fini(&executor);
            rclc_support_fini(&support);
        }

        // 연결 실패 시 대기 후 재시도 (LED 빠르게 깜빡임)
        HAL_GPIO_TogglePin(LD2_GPIO_Port, LD2_Pin);
        osDelay(100);
    }
  /* USER CODE END StartDefaultTask */
}

/* Private application code --------------------------------------------------*/
/* USER CODE BEGIN Application */
void joint_command_callback(const void * msin) {
    const sensor_msgs__msg__JointState * msg = (const sensor_msgs__msg__JointState *)msin;
    
    // 수신된 데이터 개수만큼 반복 (최대 5개)
    for (size_t i = 0; i < msg->position.size && i < 5; i++) {
        // 데이터 저장 (Publisher에서 Echo 확인용)
        feedback_pos_data[i] = msg->position.data[i];

        // 목표 라디안 계산
        double target_rad = msg->position.data[i] + offset[i];

        // 1. 라디안을 PCA9685 12비트 값으로 매핑
        // 범위 체크 및 변환
        uint16_t pwm_value;
        double calc_pwm = ((target_rad - MIN_RAD) * (MAX_PWM - MIN_PWM)) / (MAX_RAD - MIN_RAD) + MIN_PWM;
        
        if (calc_pwm > 4095) pwm_value = 4095;
        else if (calc_pwm < 0) pwm_value = 0;
        else pwm_value = (uint16_t)calc_pwm;

        // 2. 채널별 레지스터 주소 계산 (채널당 4바이트 간격)
        uint8_t channel_reg = LED0_ON_L + (i * 4);
        
        uint8_t buf[4];
        buf[0] = 0x00;             // ON Low
        buf[1] = 0x00;             // ON High
        buf[2] = pwm_value & 0xFF; // OFF Low
        buf[3] = pwm_value >> 8;   // OFF High

        // 해당 채널(i)에 I2C 전송
        HAL_I2C_Mem_Write(&hi2c1, PCA9685_ADDR, channel_reg, 1, buf, 4, 10);
    }
}
/* USER CODE END Application */

