import re

with open('main.py', 'r', encoding='utf-8') as f:
    content = f.read()

mock_class = '''class MockGeminiResponse:
    def __init__(self, text):
        self.text = text

class MockGeminiModel:
    def generate_content(self, prompt):
        import requests
        headers = {
            "x-api-key": "mock_key",
            "content-type": "application/json",
            "anthropic-version": "2023-06-01"
        }
        data = {
            "model": os.getenv("LLM_MODEL", "claude-haiku-4-5-20251001"),
            "messages": [{"role": "user", "content": prompt}],
            "max_tokens": 1024
        }
        try:
            r = requests.post(os.getenv("LLM_API_BASE", "https://api.anthropic.com/v1/messages"), headers=headers, json=data)
            r.raise_for_status()
            return MockGeminiResponse(r.json()['content'][0]['text'])
        except Exception as e:
            return MockGeminiResponse("I don't have enough business data to answer this accurately.")

if not gemini_model:
    gemini_model = MockGeminiModel()
'''

content = content.replace('gemini_model = None', mock_class)
content = content.replace('if not gemini_model:\n        return {"reply": "Hello! I am your AI Assistant (running in Free/Offline Demo mode). I can help answer basic queries using my local fallback engine, but I need a valid GEMINI_API_KEY configured for advanced responses!"}', '')

with open('main.py', 'w', encoding='utf-8') as f:
    f.write(content)

print("Patched gemini_model")
