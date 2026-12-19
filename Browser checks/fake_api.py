# the real server, with Expo's address pointing at a stand-in on this machine
import json,threading,sys
from http.server import BaseHTTPRequestHandler,HTTPServer
sys.path.insert(0,'/home/claude/wa')
class H(BaseHTTPRequestHandler):
    def do_POST(self):
        body=json.loads(self.rfile.read(int(self.headers['content-length'])))
        open('/tmp/e2e/expo.jsonl','a').write(json.dumps([self.path,body])+'\n')
        out=json.dumps({'data':[{'status':'ok','id':f'x{i}'} for i in range(len(body))] if self.path.endswith('send') else {}}).encode()
        self.send_response(200); self.send_header('content-type','application/json'); self.send_header('content-length',str(len(out))); self.end_headers(); self.wfile.write(out)
    def log_message(self,*a): pass
threading.Thread(target=HTTPServer(('127.0.0.1',8099),H).serve_forever,daemon=True).start()
from apps.api import announcements,main
announcements.PUSH_URL='http://127.0.0.1:8099/--/api/v2/push/'
f=announcements.run_forever; announcements.run_forever=lambda stop: f(stop,1)
import uvicorn; uvicorn.run(main.app,host='127.0.0.1',port=8000)
