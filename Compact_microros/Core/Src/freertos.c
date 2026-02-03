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
#include "usart.h" // huart2가 정의된 헤더
#include <rcl/rcl.h>
#include <rcl/error_handling.h>
#include <rclc/rclc.h>
#include <rclc/executor.h>
#include <uxr/client/transport.h>
#include <rmw_microxrcedds_c/config.h>
#include <rmw_microros/rmw_microros.h>

#include <std_msgs/msg/int32.h>
#include <sensor_msgs/msg/joint_state.h>
/* USER CODE END Includes */

/* Private typedef -----------------------------------------------------------*/
typedef StaticTask_t osStaticThreadDef_t;
/* USER CODE BEGIN PTD */

/* USER CODE END PTD */

/* Private define ------------------------------------------------------------*/
/* USER CODE BEGIN PD */

/* USER CODE END PD */

/* Private macro -------------------------------------------------------------*/
/* USER CODE BEGIN PM */

/* USER CODE END PM */

/* Private variables ---------------------------------------------------------*/
/* USER CODE BEGIN Variables */
extern UART_HandleTypeDef huart2; // 외부(main.c 등)에 있는 huart2를 참조하겠다는 선언
extern TIM_HandleTypeDef htim3;  // main.c(또는 tim.c)에 있는 htim3를 가져옵니다.
extern I2C_HandleTypeDef hi2c1;
// PCA9685 I2C 주소 (기본값 0x40, LSB 고려 시 0x80)
#define PCA9685_ADDR 0x40 << 1
#define LED0_ON_L 0x06
// 메시지 변수 선언
sensor_msgs__msg__JointState cmd_msg; // 수신용
sensor_msgs__msg__JointState state_msg; // 송신용

// 배열 메모리 공간 확보 (관절 1개 기준)
double pos_data[5];
double feedback_pos_data[5];
rosidl_runtime_c__String joint_name[5];
char name_buffer[20] = "joint1";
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
void joint_command_callback(const void * msin); // 추가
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
    /* Infinite loop */
    
    HAL_TIM_PWM_Start(&htim3, TIM_CHANNEL_1); // 여기서 x는 타이머 번호와 채널
    // PCA9685 초기화
    // 1. PCA9685 초기화 섹션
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

// AI 모드(Auto-Increment) 활성화 (한 번에 4바이트 쓸 때 필요)
setup_data = 0xA0;
HAL_I2C_Mem_Write(&hi2c1, PCA9685_ADDR, 0x00, 1, &setup_data, 1, 10);
    // micro-ROS configuration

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
        // printf("Error on default allocators (line %d)\n", __LINE__);
    }

    // micro-ROS app

    rcl_publisher_t publisher;
    std_msgs__msg__Int32 msg;

    /* 1. 필요한 변수 추가 */
    rcl_subscription_t subscriber;
    static sensor_msgs__msg__JointState sub_msg; // JointState 메시지 객체
    rclc_executor_t executor; 

    rclc_support_t support;
    rcl_allocator_t allocator;
    rcl_node_t node;

    allocator = rcl_get_default_allocator();

    /* 2. JointState 메시지 메모리 할당 (C언어 micro-ROS 필수 작업) */
    sub_msg.position.data = pos_data;
    sub_msg.position.capacity = 5;
    sub_msg.position.size = 0;
    //create init_options
    rclc_support_init(&support, 0, NULL, &allocator);

    // create node
    rclc_node_init_default(&node, "cubemx_node", "", &support);

    // create publisher
    rclc_publisher_init_default(
      &publisher,
      &node,
      ROSIDL_GET_MSG_TYPE_SUPPORT(std_msgs, msg, Int32),
      "cubemx_publisher");

      //
      // 1. 모든 배열의 capacity를 명시적으로 설정해야 합니다.
cmd_msg.position.data = pos_data;
cmd_msg.position.capacity = 5;
cmd_msg.position.size = 0;

// 사용하지 않더라도 아래 항목들을 NULL 또는 0으로 확실히 밀어줘야 합니다.
cmd_msg.velocity.data = NULL;
cmd_msg.velocity.capacity = 0;
cmd_msg.effort.data = NULL;
cmd_msg.effort.capacity = 0;
cmd_msg.name.data = NULL;
cmd_msg.name.capacity = 0;
      rcl_ret_t ret;
    // Subscriber 초기화
    ret = rclc_subscription_init_default(
      &subscriber, &node,
      ROSIDL_GET_MSG_TYPE_SUPPORT(sensor_msgs, msg, JointState),
      "/joint_commands"); 
      // Executor 초기화 (콜백 1개 관리)
      if (ret != RCL_RET_OK) {
    // 구독자 생성 실패 (메모리 부족 혹은 토픽명 오류)
    // printf("Sub Init Error: %d\n", ret); 
}
    ret = rclc_executor_init(&executor, &support.context, 1, &allocator);

    // Executor에 Subscriber와 콜백 함수 등록
    ret = rclc_executor_add_subscription(
      &executor, &subscriber, &sub_msg, 
      &joint_command_callback, ON_NEW_DATA); 
      if (ret != RCL_RET_OK) {
    // 실행기 등록 실패
    // printf("Executor Add Error: %d\n", ret);
}
    msg.data = 0;
    HAL_StatusTypeDef i2c_status;

    for(;;)
    {
      // 10ms 동안 수신 대기 (이게 있어야 구독이 동작함)
      
      ret = rclc_executor_spin_some(&executor, RCL_MS_TO_NS(10));
    if (ret != RCL_RET_OK) {
    // 구독자 생성 실패 (메모리 부족 혹은 토픽명 오류)
    // printf("Sub Init Error: %d\n", ret); 
}
      ret = rcl_publish(&publisher, &msg, NULL);
      if (ret != RCL_RET_OK)
      {
        // printf("Error publishing (line %d)\n", __LINE__);
      }

      msg.data++;
      // 루프가 돌고 있는지 확인 (1초마다 깜빡임)
    static uint32_t last_tick = 0;
    if (HAL_GetTick() - last_tick > 1000) {
        HAL_GPIO_TogglePin(LD2_GPIO_Port, LD2_Pin);
        last_tick = HAL_GetTick();
    }
      osDelay(10);
    }
  /* USER CODE END StartDefaultTask */
}

/* Private application code --------------------------------------------------*/
/* USER CODE BEGIN Application */
void joint_command_callback(const void * msin) {
    const sensor_msgs__msg__JointState * msg = (const sensor_msgs__msg__JointState *)msin;
    
    // 수신된 데이터 개수만큼 반복 (최대 5개)
    for (size_t i = 0; i < msg->position.size && i < 5; i++) {
        double target_rad = msg->position.data[i];

        // 1. 라디안을 PCA9685 12비트 값으로 매핑
        uint16_t pwm_value = (uint16_t)((target_rad + 1.5708) * (512 - 102) / 3.14159 + 102);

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

