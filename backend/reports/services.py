import json
import os
import requests
from django.conf import settings
from django.db.models import Avg, Func
from pypdf import PdfReader
from dotenv import load_dotenv # New import
from farms.models import Farm
from .models import Report


# --- LLM Configuration ---
URL = "https://gms.ssafy.io/gmsapi/api.openai.com/v1/chat/completions"
MODEL_NAME = "gpt-4o-mini"
PDF_DIR = os.path.join(settings.BASE_DIR, "papers") # Assuming 'papers' is directly under BE_Django
KEYWORDS = ["온도", "습도", "딸기", "곰팡이", "Botrytis", "pH"]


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
        avg_severity=Round(Avg('severity')),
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
        "avg_severity": agg_data['avg_severity'],
        "avg_illumination": agg_data['avg_illumination'],
        "avg_air_temperature": agg_data['avg_air_temperature'],
        "avg_air_humidity": agg_data['avg_air_humidity'],
    }


# --- [함수] 텍스트 기반 지식 추출 ---
def build_knowledge_base_simple(pdf_dir: str, keywords: list) -> str:
    print(f"[reports] Collecting knowledge from PDFs... (path: {pdf_dir})")
    relevant_chunks = []
    
    if not os.path.exists(pdf_dir):
        print(f"[reports] PDF directory not found: '{pdf_dir}'. Proceeding without knowledge base.")
        return "참조할 논문이 없습니다."

    for file_name in os.listdir(pdf_dir):
        if file_name.lower().endswith(".pdf"):
            path = os.path.join(pdf_dir, file_name)
            try:
                reader = PdfReader(path)
                for i, page in enumerate(reader.pages):
                    text = page.extract_text()
                    if text and any(kw.lower() in text.lower() for kw in keywords):
                        # 출처 명시를 위해 파일명 포함
                        relevant_chunks.append(f"[[출처: {file_name}, {i+1}페이지]]\n{text[:800]}...")
            except Exception as e:
                print(f"[reports] PDF read error: {file_name} - {e}")
    
    if not relevant_chunks:
        print("[reports] No relevant content found in PDFs. Proceeding without knowledge base.")
        return "관련된 논문 내용을 찾을 수 없습니다."

    return "\n\n".join(relevant_chunks[:6]) # 토큰 절약을 위해 상위 6개만


def build_llm_prompt(sensor_data: dict, knowledge_context: str) -> list: # Changed return type to list
    """
    센서 데이터와 지식 기반을 바탕으로 LLM에 전송할 메시지 목록을 생성합니다.
    LLM에게 JSON 형식으로 응답하도록 명시합니다.
    """
    data_str = json.dumps(sensor_data, indent=2, ensure_ascii=False)
    
    # --- [핵심] JSON 출력을 강제하는 시스템 프롬프트 수정 ---
    system_prompt_content = f"""
당신은 '스마트팜 딸기 병해충 진단 AI 전문가'입니다.
제공된 [참고 논문 지식]과 [현재 센서 데이터]만을 바탕으로, 농가 주인이 이해하기 쉽지만 전문적인 '정밀 진단 리포트'를 JSON 형식으로 작성하세요.

[지침]
1. 어조: 매우 전문적이고 객관적이며, 신뢰감 있는 어조 ("~입니다", "~판단됩니다")
2. 근거 중심: 주장을 할 때는 반드시 제공된 논문 내용을 인용하여 근거를 대시오. (예: "Bulger 연구에 따르면...")
3. 구조 강제: 아래의 [JSON 출력 양식]을 그대로 따르시오. 양식을 어기지 마시오.
4. 모든 내용은 한국어로 작성해야 합니다.

[JSON 출력 양식]
{{
    "current_situation": "(각 항목별로 온습도, pH가 적절한지, 어떤 병해에 취약한 범위인지 논문을 근거로 분석하고, 각 수치가 작물 성장에 어떤 의미를 가지는지 해석한 내용)",
    "recommended_actions": "(분석된 현재 상황을 바탕으로, 농장 환경을 최적의 상태로 개선하기 위한 구체적인 조치들을 제안. 예를 들어, '토양 습도가 낮으므로 관수 시스템을 가동하세요' 또는 '질소(N) 수치가 기준치보다 높으니 양액 공급량을 조절하세요' 와 같이 명확하고 실행 가능한 권장 사항을 3가지 이상 제시)",
    "summary_report": "(위 내용을 종합하여 농장 관리자가 현 상황과 필요한 조치를 빠르게 파악할 수 있도록 전체 내용을 요약)",
    "three_line_summary": "(전체 리포트의 핵심 내용만 간추려 3줄로 요약)",
    "risk_level": "(현재 농장의 전반적인 위험도를 0부터 100까지의 백분율 수치로 나타낸 float 또는 int 값)"
}}

---
[참고 문헌]
(인용한 논문 파일명들 나열)

[참고 논문 지식]
{knowledge_context}
    """

    user_message_content = f"현재 센서 데이터: {data_str}. 위 지침에 따라 상세 리포트를 작성해줘."

    return [
        {"role": "system", "content": system_prompt_content},
        {"role": "user", "content": user_message_content}
    ]


def call_llm_api_requests(messages: list) -> dict:
    """
    requests 라이브러리를 사용하여 LLM API를 호출하고 결과를 파싱합니다.
    """
    load_dotenv() # Ensure .env is loaded for API_KEY
    api_key = os.environ.get("OPENAI_API_KEY")

    if not api_key:
        print("Error: OPENAI_API_KEY is not set in environment variables.")
        return {}
    
    headers = {
        "Content-Type": "application/json", 
        "Authorization": f"Bearer {api_key}"
    }

    payload = {
        "model": MODEL_NAME,
        "messages": messages,
        "temperature": 0.3, # 0.3으로 낮춰서 할루시네이션을 줄이고 분석적 성향 강화
        "response_format": {"type": "json_object"} # JSON 응답 강제
    }

    try:
        res = requests.post(URL, headers=headers, json=payload)
        res.raise_for_status() # Raise an exception for HTTP errors (4xx or 5xx)
        
        response_json = res.json()
        
        # LLM이 JSON 객체를 직접 반환하도록 프롬프트와 response_format을 설정했으므로,
        # 이 응답 전체가 우리가 원하는 리포트 데이터가 됩니다.
        # analysis_result 키를 사용하는 대신, response_json 자체를 반환합니다.
        # 단, response_json['choices'][0]['message']['content'] 가 문자열 JSON 이므로
        # 이를 다시 json.loads() 해야 합니다.
        llm_report_content = json.loads(response_json['choices'][0]['message']['content'])
        return llm_report_content

    except requests.exceptions.HTTPError as e:
        print(f"LLM API HTTP Error: {e}")
        try:
            print(f"Response content: {res.text}")
        except:
            pass
        return {}
    except requests.exceptions.ConnectionError as e:
        print(f"LLM API Connection Error: {e}")
        return {}
    except requests.exceptions.Timeout as e:
        print(f"LLM API Timeout Error: {e}")
        return {}
    except requests.exceptions.RequestException as e:
        print(f"LLM API Request Error: {e}")
        return {}
    except json.JSONDecodeError as e:
        print(f"Error decoding JSON from LLM response: {e}")
        try:
            print(f"Received content: {res.text}")
        except:
            pass
        return {}
    except Exception as e:
        print(f"An unexpected error occurred during LLM API call: {e}")
        return {}


def generate_and_save_report(farm_id: int):
    """
    특정 농장의 리포트를 생성하고 데이터베이스에 저장합니다.
    """
    load_dotenv() # Load environment variables, including OPENAI_API_KEY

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

    # 2. 지식 기반 구축
    knowledge_context = build_knowledge_base_simple(PDF_DIR, KEYWORDS)

    # 3. LLM 프롬프트 생성 (messages list)
    messages = build_llm_prompt(sensor_data, knowledge_context)

    # 4. LLM API 호출
    llm_report_data = call_llm_api_requests(messages) # Changed from llm_response to llm_report_data
    
    if not llm_report_data:
        print(f"Failed to generate report from LLM for farm {farm.name} (id={farm_id}).")
        return None

    # LLM 응답 (JSON 딕셔너리)를 Report 모델 필드에 매핑
    try:
        report = Report.objects.create(
            farm=farm,
            current_situation=llm_report_data.get("current_situation", ""),
            recommended_actions=llm_report_data.get("recommended_actions", ""),
            summary_report=llm_report_data.get("summary_report", ""),
            three_line_summary=llm_report_data.get("three_line_summary", ""),
            risk_level=float(llm_report_data.get("risk_level", 0.0)), # risk_level은 float으로 강제
        )
        print(f"Successfully created report for farm {farm.name} (id={farm.id}, report_id={report.id}).")
        return report
    except Exception as e:
        print(f"Error saving report for farm {farm.name}: {e}")
        return None
