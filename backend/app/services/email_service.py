import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from app.config import settings

logger = logging.getLogger(__name__)

def build_otp_email_html(otp_code: str) -> str:
    return f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Rajendra Diamond Jewels — Password Reset Verification</title>
  <style>
    body {{
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: #F7F3ED;
      margin: 0;
      padding: 30px 15px;
      color: #1F1F1F;
    }}
    .email-container {{
      max-width: 560px;
      margin: 0 auto;
      background: #FFFFFF;
      border: 1px solid #E5DED3;
      border-radius: 4px;
      overflow: hidden;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
    }}
    .email-header {{
      background-color: #141414;
      padding: 28px 24px;
      text-align: center;
      border-bottom: 2px solid #B89B5E;
    }}
    .brand-title {{
      color: #FAF7F2;
      font-size: 20px;
      font-weight: 600;
      letter-spacing: 0.15em;
      text-transform: uppercase;
      margin: 0;
      font-family: 'Playfair Display', Georgia, serif;
    }}
    .brand-subtitle {{
      color: #B89B5E;
      font-size: 11px;
      letter-spacing: 0.25em;
      text-transform: uppercase;
      margin-top: 6px;
    }}
    .email-body {{
      padding: 36px 32px;
      text-align: center;
    }}
    .h1-title {{
      font-size: 20px;
      font-weight: 500;
      color: #1F1F1F;
      margin: 0 0 12px 0;
      font-family: 'Playfair Display', Georgia, serif;
    }}
    .intro-text {{
      font-size: 14px;
      line-height: 1.6;
      color: #77716A;
      margin: 0 0 24px 0;
    }}
    .otp-card {{
      background: #FAF7F2;
      border: 1px dashed #B89B5E;
      border-radius: 4px;
      padding: 20px;
      margin: 24px 0;
      display: inline-block;
      min-width: 220px;
    }}
    .otp-code {{
      font-size: 36px;
      font-weight: 700;
      color: #B89B5E;
      letter-spacing: 0.3em;
      font-family: 'Courier New', Courier, monospace;
      margin: 0;
    }}
    .expiry-note {{
      font-size: 12px;
      color: #8C827A;
      margin-top: 8px;
      font-weight: 500;
    }}
    .warning-box {{
      background: #FFF9ED;
      border-left: 3px solid #B89B5E;
      padding: 12px 16px;
      text-align: left;
      font-size: 12px;
      line-height: 1.5;
      color: #5C5446;
      margin: 24px 0 0 0;
      border-radius: 2px;
    }}
    .email-footer {{
      background-color: #F7F3ED;
      border-top: 1px solid #E5DED3;
      padding: 20px 24px;
      text-align: center;
      font-size: 11px;
      color: #8C827A;
      line-height: 1.6;
    }}
  </style>
</head>
<body>
  <div class="email-container">
    <div class="email-header">
      <div class="brand-title">Rajendra Diamond Jewels</div>
      <div class="brand-subtitle">Surat Atelier — Staff Security</div>
    </div>
    <div class="email-body">
      <h1 class="h1-title">Staff Portal Password Reset</h1>
      <p class="intro-text">
        A request was received to reset the password for your Rajendra Diamond Jewels Staff Portal account. 
        Please use the single-use verification code below to complete the reset.
      </p>

      <div class="otp-card">
        <div class="otp-code">{otp_code}</div>
        <div class="expiry-note">Valid for 5 minutes (300 seconds)</div>
      </div>

      <div class="warning-box">
        <strong>Security Notice:</strong> Never share this verification code with anyone. 
        Rajendra Diamond Jewels staff will never ask for your code. 
        If you did not request this password reset, please ignore this email; your existing password will remain unchanged.
      </div>
    </div>
    <div class="email-footer">
      Rajendra Diamond Jewels &bull; 1st Floor Opp. Devkrupa Building, Mahidharpura, Surat 395003<br>
      Automated Security Notification &bull; Do Not Reply
    </div>
  </div>
</body>
</html>"""

def build_otp_email_text(otp_code: str) -> str:
    return f"""RAJENDRA DIAMOND JEWELS — STAFF PORTAL PASSWORD RESET
Surat Atelier — Fine Jewellery

Your verification code is: {otp_code}

This code is valid for 5 minutes (300 seconds) and can only be used once.

Security Notice:
Never share this code with anyone. If you did not request a password reset, please ignore this email.

Rajendra Diamond Jewels
1st floor opp Devkrupa Building, Mahidharpura 395003, Surat
"""

def print_dev_mock_otp(to_email: str, otp_code: str):
    banner = "=" * 70
    msg = f"""
{banner}
[DEV MOCK OTP] RAJENDRA DIAMOND JEWELS - STAFF PASSWORD RESET
RECIPIENT : {to_email}
OTP CODE  : {otp_code}
VALID FOR : 5 minutes (300 seconds)
NOTE      : Use this OTP to test the reset flow in your browser.
{banner}
"""
    print(msg, flush=True)
    logger.info(f"[DEV MOCK OTP] Code for {to_email}: {otp_code}")

def send_otp_email(to_email: str, otp_code: str) -> dict:
    """
    Sends the password reset OTP using Gmail SMTP (free App Password).
    Falls back to console mock in development or if SMTP credentials are not configured.
    """
    smtp_pass = (settings.SMTP_PASS or "").strip()
    is_mock = settings.DEV_MOCK_OTP

    # If no SMTP password provided, immediately print mock OTP in dev mode
    if not smtp_pass:
        print_dev_mock_otp(to_email, otp_code)
        return {
            "delivered": False,
            "mock": True,
            "message": "OTP printed to console (mock mode active because SMTP_PASS is not configured)."
        }

    # Attempt SMTP transmission via Gmail
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = "Rajendra Diamond Jewels — Staff Portal Password Reset OTP"
        msg["From"] = f"Rajendra Diamond Jewels <{settings.SMTP_USER}>"
        msg["To"] = to_email

        # Attach text and HTML versions
        part_text = MIMEText(build_otp_email_text(otp_code), "plain", "utf-8")
        part_html = MIMEText(build_otp_email_html(otp_code), "html", "utf-8")
        msg.attach(part_text)
        msg.attach(part_html)

        host = settings.SMTP_HOST
        port = settings.SMTP_PORT

        if port == 465:
            with smtplib.SMTP_SSL(host, port, timeout=12) as server:
                server.login(settings.SMTP_USER, smtp_pass)
                server.sendmail(settings.SMTP_USER, [to_email], msg.as_string())
        else:
            with smtplib.SMTP(host, port, timeout=12) as server:
                server.starttls()
                server.login(settings.SMTP_USER, smtp_pass)
                server.sendmail(settings.SMTP_USER, [to_email], msg.as_string())

        logger.info(f"Successfully dispatched OTP email via Gmail SMTP to {to_email}")
        if is_mock:
            print_dev_mock_otp(to_email, otp_code)
        return {
            "delivered": True,
            "mock": False,
            "message": "OTP sent successfully to recovery email address."
        }
    except Exception as e:
        logger.error(f"Failed to send email via SMTP ({host}:{port}): {e}")
        # If SMTP fails and mock mode is allowed, print to console so development is never blocked
        if is_mock:
            print_dev_mock_otp(to_email, otp_code)
            return {
                "delivered": False,
                "mock": True,
                "message": f"SMTP delivery failed ({e}); OTP printed to console for testing."
            }
        raise e
