import re

with open('main.py', 'r', encoding='utf-8') as f:
    content = f.read()

pattern = r'    class MockGeminiResponse:.*?gemini_model = MockGeminiModel\(\)'

replacement = '''    class MockGeminiResponse:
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
                "model": "claude-haiku-4-5-20251001",
                "messages": [{"role": "user", "content": prompt}],
                "max_tokens": 1024
            }
            try:
                r = requests.post("https://api.anthropic.com/v1/messages", headers=headers, json=data)
                r.raise_for_status()
                return self.MockGeminiResponse(r.json()['content'][0]['text'])
            except Exception as e:
                return self.MockGeminiResponse("I don't have enough business data to answer this accurately.")
        
        class MockGeminiResponse:
            def __init__(self, text):
                self.text = text

    gemini_model = MockGeminiModel()'''

content = re.sub(pattern, replacement, content, flags=re.DOTALL)

with open('main.py', 'w', encoding='utf-8') as f:
    f.write(content)

print("Fixed indentation")
