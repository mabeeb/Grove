# Shared by the other checks: api() and mk().
import json,re,urllib.request
from playwright.sync_api import sync_playwright
A='http://localhost:8000'
def api(path,body=None,tok=None):
    r=urllib.request.Request(A+path,data=json.dumps(body).encode() if body is not None else None,headers={'Content-Type':'application/json',**({'Authorization':'Bearer '+tok} if tok else {})})
    try: 
        with urllib.request.urlopen(r) as x: return x.status,json.load(x)
    except urllib.error.HTTPError as e: return e.code,json.loads(e.read() or b'{}')
def mk(email,pw='StrongPass!1'):
    _,r=api('/v1/auth/register',{'email':email,'password':pw,'nickname':'Kemi','date_of_birth':'1995-05-10'})
    return api('/v1/auth/verify-email',{'email':email,'code':r['dev_code']})[1]
n=0
