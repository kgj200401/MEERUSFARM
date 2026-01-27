import builtins
import typing
import typing_extensions

# 1. 라이브러리 내부 타입 에러 원천 봉쇄 패치
for name in ['Type', 'Tuple', 'List', 'Dict', 'Any', 'Union', 'Optional']:
    if not hasattr(builtins, name):
        setattr(builtins, name, getattr(typing, name, getattr(typing_extensions, name, None)))

import os
import base64
import requests
import pandas as pd
import matplotlib.pyplot as plt
from dotenv import load_dotenv

load_dotenv()
API_KEY = os.environ.get("OPENAI_API_KEY")
GMS_URL = "https://gms.ssafy.io/gmsapi/api.openai.com/v1/chat/completions"

# [GMS 전용 커스텀 LLM 클래스]
def get_gms_provider():
    from semantica.llms import OpenAI
    class GMSProvider(OpenAI):
        def generate(self, messages, **kwargs):
            if isinstance(messages, str):
                formatted_messages = [{"role": "system", "content": "당신은 스마트팜 농학 전문가입니다."}, 
                                      {"role": "user", "content": messages}]
            else:
                formatted_messages = messages

            headers = {"Content-Type": "application/json", "Authorization": f"Bearer {API_KEY}"}
            payload = {"model": "gpt-4o", "messages": formatted_messages, "max_tokens": 2000}
            
            response = requests.post(GMS_URL, headers=headers, json=payload)
            resp_json = response.json()
            if "choices" not in resp_json:
                return f"GMS 응답 오류: {resp_json}"
            return resp_json['choices'][0]['message']['content']
    return GMSProvider(api_key=API_KEY)

def build_strawberry_knowledge():
    """논문에서 지식을 추출하여 그래프 구축"""
    print("📂 Step 1: Semantica 기반 멀티 논문 지식 그래프 구축 중...")
    from semantica.ingest import FileIngestor
    from semantica.parse import DocumentParser
    from semantica.semantic_extract import NERExtractor, RelationExtractor
    from semantica.kg import GraphBuilder

    ingestor = FileIngestor()
    sources = ingestor.ingest("data/") 
    parser = DocumentParser()
    ner_extractor = NERExtractor(method="ml") 
    rel_extractor = RelationExtractor(method="dependency") 
    
    all_entities, all_relations = [], []
    
    for source in sources:
        source_path = str(source.path) if hasattr(source, 'path') else str(source)
        if not source_path.lower().endswith(".pdf"): continue
            
        print(f"  - 논문 분석 중: {os.path.basename(source_path)}")
        try:
            doc_result = parser.parse(source_path)
            doc_text = doc_result.get('full_text', str(doc_result)) if isinstance(doc_result, dict) else str(doc_result)
            
            if doc_text.strip():
                entities = ner_extractor.extract(doc_text)
                relationships = rel_extractor.extract(doc_text, entities=entities)
                all_entities.extend(entities)
                all_relations.extend(relationships)
        except Exception as e:
            print(f"    ⚠️ 분석 오류: {e}")
    
    builder = GraphBuilder()
    kg = builder.build({"entities": all_entities, "relationships": all_relations})
    print(f"✅ 지식 추출 완료: 개체 {len(all_entities)}개, 관계 {len(all_relations)}개")
    return kg

def run_project():
    from semantica.context import AgentContext
    from semantica.vector_store import VectorStore

    print("🚀 스마트팜 정밀 진단 시스템 가동...")
    sensor_path, image_dir = "data/sensor.csv", "data/images"
    
    try:
        strawberry_kg = build_strawberry_knowledge()
        df = pd.read_csv(sensor_path)
        latest_data = df.iloc[-1].to_dict()
        image_files = [f for f in os.listdir(image_dir) if f.endswith(('.jpg', '.png', '.jpeg'))]
        latest_image_path = os.path.join(image_dir, image_files[-1])
    except Exception as e:
        print(f"❌ 데이터 로드 실패: {e}"); return

    print(f"🤖 Step 2: 지식 그래프 기반 추론 및 GMS 진단 리포트 생성 중...")
    
    # 벡터 스토어 초기화 및 컨텍스트 설정
    v_store = VectorStore(backend="faiss", dimension=384) 
    context = AgentContext(vector_store=v_store, knowledge_graph=strawberry_kg)
    gms_llm = get_gms_provider()
    
    # [추가팁 적용] 한/영 병행 정밀 쿼리 및 지시사항 구체화
    query = f"""
    [Target] Strawberry Gray Mold (Botrytis cinerea) Analysis
    [Current Environment] Temperature: {latest_data['temperature']}°C, Humidity: {latest_data['humidity']}%
    
    위 데이터를 바탕으로 구축된 지식 그래프 내의 연구 논문 근거들을 검색하여 다음 리포트를 한국어로 작성하시오:
    
    1. **병해 위험 분석**: 논문에서 제시하는 발생 조건(Threshold)과 현재 환경 수치를 정밀 비교할 것.
    2. **논문 근거 제시**: 분석에 활용된 논문의 핵심 수치나 연구 결과를 반드시 인용할 것.
    3. **전문적 조치 권고**: 현재 상태에서 병해 예방 또는 해결을 위해 즉시 실행 가능한 '조치 사항(Recommended Actions)'을 상세히 제안할 것.
    4. 지식 그래프에 직접적인 수치가 부족하다면, 검색된 개체(Entities)들 간의 관계를 유추하여 최선의 전문가적 조언을 제공할 것.
    """

    # [추가팁 적용] top_k를 20으로 늘려 더 많은 지식 파편을 참고하게 함
    reasoning_result = context.query_with_reasoning(
        query=query, 
        llm_provider=gms_llm, 
        max_hops=2,
        top_k=20 
    )
    
    analysis_result = reasoning_result['response']

    print("\n--- [Semantica 정밀 진단 결과] ---\n", analysis_result)

    # 리포트 저장 및 시각화
    os.makedirs("reports", exist_ok=True)
    plt.figure(figsize=(10, 5)); plt.plot(df['timestamp'], df['temperature'], color='red', label='Temp'); 
    plt.plot(df['timestamp'], df['humidity'], color='blue', label='Humidity'); plt.legend(); plt.savefig("reports/trend_chart.png")
    
    with open("reports/Final_Report.md", "w", encoding="utf-8") as f:
        f.write(f"# 🍓 스마트팜 병해 진단 및 전문 조치 리포트\n\n{analysis_result}")
    print(f"\n✅ 최종 리포트가 생성되었습니다: reports/Final_Report.md")

if __name__ == "__main__":
    run_project()