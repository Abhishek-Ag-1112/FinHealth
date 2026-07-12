import sys

print("=== Python Diagnostics ===")
print("Python executable:", sys.executable)
print("Python version:", sys.version)
print("sys.path entries:")
for path in sys.path:
    print(f" - {path}")

print("\n=== Testing Imports ===")

try:
    import qrcode
    print("✅ qrcode imported successfully!")
except Exception as e:
    print("❌ qrcode import failed!")
    print(f"   Error Type: {type(e).__name__}")
    print(f"   Error Message: {e}")

try:
    import reportlab
    from reportlab.lib.pagesizes import letter
    from reportlab.platypus import SimpleDocTemplate
    print("✅ reportlab imported successfully!")
except Exception as e:
    print("❌ reportlab import failed!")
    print(f"   Error Type: {type(e).__name__}")
    print(f"   Error Message: {e}")
