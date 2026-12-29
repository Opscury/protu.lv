#!/usr/bin/env python3
"""Nosūta vienu vēstuli: JSON {to, replyTo, subject, text} no stdin, SMTP iestatījumi no vides (kā meiju-kontakts)."""
import json
import os
import smtplib
import sys
from email.message import EmailMessage
from email.utils import formataddr, formatdate, make_msgid

m = json.load(sys.stdin)
sender = os.environ.get("MAIL_FROM", os.environ["EMAIL_HOST_USER"])
msg = EmailMessage()
msg["Subject"] = m["subject"]
msg["From"] = formataddr(("Nevajag", sender))
msg["To"] = m["to"]
msg["Reply-To"] = m["replyTo"]
msg["Date"] = formatdate(localtime=True)
msg["Message-ID"] = make_msgid(domain=sender.split("@")[1])
msg.set_content(m["text"])
with smtplib.SMTP_SSL(os.environ["EMAIL_HOST"], int(os.environ.get("EMAIL_PORT", "465")), timeout=20) as smtp:
    smtp.login(os.environ["EMAIL_HOST_USER"], os.environ["EMAIL_HOST_PASSWORD"])
    smtp.send_message(msg)
