import re

with open('src/components/Dashboards/ManagerDashboard.js', 'r', encoding='utf-8') as f:
    text = f.read()

# Very rudimentary tag counting
open_divs = len(re.findall(r'<div\b[^>]*>', text))
close_divs = len(re.findall(r'</div>', text))

print(f"divs: +{open_divs} -{close_divs} = {open_divs - close_divs}")

open_Layout = len(re.findall(r'<Layout\b[^>]*>', text))
close_Layout = len(re.findall(r'</Layout>', text))

print(f"Layouts: +{open_Layout} -{close_Layout} = {open_Layout - close_Layout}")

