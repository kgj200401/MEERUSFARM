import json
from django.db.models import Avg, Func
from farms.models import Farm, Sector
from .models import Report

class Round(Func):
    function = 'ROUND'
    template = '%(function)s(%(expressions)s, 2)'

def get_farm_sensor_data(farm: Farm) -> dict:
    """
    농장 전체 섹터의 센서 데이터 평균을 계산합니다.
    """
    sectors = farm.sectors.all()
    if not sectors.exists():
        return {}

    # 각 섹터의 NPK 값을 분해하여 평균 계산
    n_values, p_values, k_values = [], [], []
    for sector in sectors:
        if isinstance(sector.soil_npk, dict):
            n_values.append(sector.soil_npk.get('N', 0))
            p_values.append(sector.soil_npk.get('P', 0))
            k_values.append(sector.soil_npk.get('K', 0))

    avg_n = sum(n_values) / len(n_values) if n_values else 0
    avg_p = sum(p_values) / len(p_values) if p_values else 0
    avg_k = sum(k_values) / len(k_values) if k_values else 0

    # 나머지 센서 데이터 평균 계산
    agg_data = sectors.aggregate(
        avg_soil_temperature=Round(Avg('soil_temperature')),
        avg_soil_humidity=Round(Avg('soil_humidity')),
        avg_soil_ph=Round(Avg('soil_ph')),
        avg_pest=Round(Avg('pest')),
        avg_illumination=Round(Avg('illumination')),
        avg_air_temperature=Round(Avg('air_temperature')),
        avg_air_humidity=Round(Avg('air_humidity')),
    )

    return {
        "farm_name": farm.name,
        "sector_count": sectors.count(),
        "avg_soil_temperature": agg_data['avg_soil_temperature'],
        "avg_soil_humidity": agg_data['avg_soil_humidity'],
        "avg_soil_ph": agg_data['avg_soil_ph'],
        "avg_soil_npk": {"N": round(avg_n, 2), "P": round(avg_p, 2), "K": round(avg_k, 2)},
        "avg_pest": agg_data['avg_pest'],
        "avg_illumination": agg_data['avg_illumination'],
        "avg_air_temperature": agg_data['avg_air_temperature'],
        "avg_air_humidity": agg_data['avg_air_humidity'],
    }

def build_vllm_prompt(sensor_data: dict) -> str:
    """
    센서 데이터를 기반으로 vLLM에 전송할 프롬프트를 생성합니다.
    """
    if not sensor_data:
        return ""

    data_str = json.dumps(sensor_data, indent=2, ensure_ascii=False)
    
    prompt = f"""
다음은 스마트팜의 현재 센서 데이터입니다:
{data_str}

이 데이터를 기반으로 아래 형식에 맞춰 상세한 리포트를 작성해 주십시오.

1.  **현재 상황**: 각 센서 데이터(토양 온도/습도/pH/NPK, 공기 온도/습도, 조도, 병충해 비율 등)를 분석하여 현재 농장 환경 상태를 종합적으로 설명합니다. 각 수치가 작물 성장에 어떤 의미를 가지는지 해석을 포함해야 합니다.

2.  **권장 조치사항**: 분석된 현재 상황을 바탕으로, 농장 환경을 최적의 상태로 개선하기 위한 구체적인 조치들을 제안합니다. 예를 들어, '토양 습도가 낮으므로 관수 시스템을 가동하세요' 또는 '질소(N) 수치가 기준치보다 높으니 양액 공급량을 조절하세요' 와 같이 명확하고 실행 가능한 권장 사항을 제시해야 합니다.

3.  **요약 리포트**: 위 내용을 종합하여 농장 관리자가 현 상황과 필요한 조치를 빠르게 파악할 수 있도록 전체 내용을 요약합니다.

4.  **3줄 요약**: 전체 리포트의 핵심 내용만 간추려 3줄로 요약합니다.
5.  **위험 정도**: 현재 농장의 전반적인 위험도를 0부터 100까지의 백분율 수치로 나타냅니다.

결과는 반드시 아래와 같은 JSON 형식으로 반환해야 하며, 각 키의 값은 문자열이어야 합니다. `risk_level`의 값은 정수 또는 실수여야 합니다:
{{
    "current_situation": "...",
    "recommended_actions": "...",
    "summary_report": "...",
    "three_line_summary": "...",
    "risk_level": 0.0
}}
"""
    return prompt

def call_vllm_api(prompt: str) -> dict:
    """
    vLLM API를 호출하고 결과를 파싱합니다. (가상 구현)
    """
    # ==============================================================================
    # TODO: 실제 vLLM API 엔드포인트와 요청 로직을 여기에 구현해야 합니다.
    # 예:
    # import requests
    # vllm_endpoint = "http://your_vllm_server:port/generate"
    # response = requests.post(vllm_endpoint, json={"prompt": prompt})
    # if response.status_code == 200:
    #     try:
    #         # vLLM이 JSON 형식의 문자열을 반환한다고 가정
    #         return json.loads(response.text)
    #     except json.JSONDecodeError:
    #         # 오류 처리
    #         return {}
    # else:
    #     # 오류 처리
    #     return {}
    # ==============================================================================

    # 아래는 개발 및 테스트를 위한 가상 응답입니다.
    print("--- VLLM Prompt ---")
    print(prompt)
    print("--------------------")
    
    dummy_response = {
        "current_situation": "농장 내 평균 토양 온도는 21°C, 습도는 58%로 작물 생육에 비교적 적절한 상태입니다. 다만, 일부 구역에서 질소(N) 수치가 다소 높게 나타나고 있으며, 병충해 비율이 5%로 관리가 필요한 시점입니다.",
                "recommended_actions": """1. 질소(N) 과잉 공급을 막기 위해 양액 농도를 10% 줄여서 공급하십시오.
2. 병충해 확산 방지를 위해 해당 구역에 친환경 방제를 즉시 실시하고, 주 2회 주기적으로 예찰 활동을 강화하십시오.
3. 야간 조도가 부족하므로, 보광등 점등 시간을 1시간 늘려 총 6시간으로 설정하십시오.""",
        "summary_report": "현재 농장은 전반적으로 양호한 환경을 유지하고 있으나, 토양 질소 과잉과 초기 병충해 발생이 관찰됩니다. 양액 조절 및 방제 조치를 통해 생산성을 더욱 향상시킬 수 있습니다.",
                "three_line_summary": """토양 질소 수치가 높아 양액 조절이 필요합니다.
초기 병충해가 발견되어 즉각적인 방제가 요구됩니다.
전반적인 생육 환경은 양호한 편입니다.""",
        "risk_level": 25.5
    }
    return dummy_response


def generate_and_save_report(farm_id: int):
    """
    특정 농장의 리포트를 생성하고 데이터베이스에 저장합니다.
    """
    try:
        farm = Farm.objects.get(id=farm_id)
    except Farm.DoesNotExist:
        print(f"Farm with id={farm_id} not found.")
        return None

    # 1. 센서 데이터 수집
    sensor_data = get_farm_sensor_data(farm)
    if not sensor_data:
        print(f"No sensor data available for farm {farm.name} (id={farm_id}).")
        return None

    # 2. vLLM 프롬프트 생성
    prompt = build_vllm_prompt(sensor_data)

    # 3. vLLM API 호출
    report_data = call_vllm_api(prompt)
    if not report_data:
        print(f"Failed to generate report from vLLM for farm {farm.name} (id={farm_id}).")
        return None

    # 4. 리포트 객체 생성 및 저장
    try:
        report = Report.objects.create(
            farm=farm,
            current_situation=report_data.get("current_situation", ""),
            recommended_actions=report_data.get("recommended_actions", ""),
            summary_report=report_data.get("summary_report", ""),
            three_line_summary=report_data.get("three_line_summary", ""),
            risk_level=report_data.get("risk_level", 0.0),
        )
        print(f"Successfully created report for farm {farm.name} (id={farm.id}, report_id={report.id}).")
        return report
    except Exception as e:
        print(f"Error saving report for farm {farm.name}: {e}")
        return None

