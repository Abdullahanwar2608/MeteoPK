import os
import glob

def refactor():
    files = glob.glob('src/pages/*.jsx')
    for f in files:
        with open(f, 'r') as file:
            content = file.read()
            
        # Recharts common properties
        content = content.replace('rgba(255,255,255,0.05)', '#e0e0e0')
        content = content.replace('rgba(255,255,255,0.04)', '#e0e0e0')
        content = content.replace('rgba(255,255,255,0.02)', '#f5f5f5')
        content = content.replace('rgba(255,255,255,0.1)', '#cccccc')
        content = content.replace('fill: "#546e7a"', 'fill: "#666666"')
        content = content.replace('fill: "#90a4ae"', 'fill: "#333333"')
        content = content.replace('color: "#e8eaf6"', 'color: "#000000"')
        content = content.replace('color: "#90a4ae"', 'color: "#666666"')
        content = content.replace('background: "#0d1424"', 'background: "#ffffff"')
        content = content.replace('border: "1px solid rgba(0,212,255,0.2)"', 'border: "1px solid #cccccc"')
        
        # Specific gradients in Overview
        content = content.replace('stopColor="#ff6b6b"', 'stopColor="#333333"')
        content = content.replace('stopColor="#ff922b"', 'stopColor="#666666"')
        content = content.replace('stopColor="#00d4ff"', 'stopColor="#000000"')
        content = content.replace('stopColor="#0066ff"', 'stopColor="#999999"')
        
        # Some specific colors
        content = content.replace('color="#00d4ff"', 'color="#000000"')
        content = content.replace('color="#ff6b6b"', 'color="#333333"')
        content = content.replace('color="#cc5de8"', 'color="#666666"')
        content = content.replace('color="#ffd43b"', 'color="#999999"')
        
        # Scatter/Line fills
        content = content.replace('fill="#00d4ff"', 'fill="#000000"')
        content = content.replace('stroke="#00d4ff"', 'stroke="#000000"')
        content = content.replace('stroke="#ff6b6b"', 'stroke="#666666"')
        
        with open(f, 'w') as file:
            file.write(content)
            
if __name__ == '__main__':
    refactor()
