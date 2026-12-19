import subprocess,os,time,json,datetime
from playwright.sync_api import sync_playwright
n=0;bad=0
def ok(c,m):
    global n,bad; n+=1; bad+=not c; print(('PASS ' if c else 'FAIL ')+m)
exec(open('/tmp/e2e/run.py').read().split("n=0")[0])
R='/home/claude/wa'
for f in ('t.sqlite3','t.sqlite3-wal','t.sqlite3-shm','expo.jsonl'): os.path.exists('/tmp/e2e/'+f) and os.remove('/tmp/e2e/'+f)
env={**os.environ,'WORKOUT_APP_DB_PATH':'/tmp/e2e/t.sqlite3','WORKOUT_APP_SECRET_KEY_FILE':'/tmp/e2e/secret.key','WORKOUT_APP_DEV_CODES':'true','WORKOUT_APP_ENV':'development','GROVE_EMAIL_ENABLED':'0','NO_PROXY':'127.0.0.1,localhost'}
ps=[subprocess.Popen([R+'/.venv/bin/python','/tmp/e2e/fake_api.py'],cwd=R,env=env,stdout=open('/tmp/e2e/api.log','w'),stderr=subprocess.STDOUT),
 subprocess.Popen(['python3','-m','http.server','8081','--bind','127.0.0.1','-d',R+'/apps/web/dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL),
 subprocess.Popen(['npx','vite','preview','--port','8082','--host','127.0.0.1'],cwd=R+'/apps/admin',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)]
time.sleep(8)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); errs=[]
    def ctx(w,h):
        g=b.new_context(viewport={'width':w,'height':h},timezone_id='America/Denver').new_page(); g.on('pageerror',lambda e:errs.append(str(e))); return g
    s=mk('kemi@example.com')
    r=urllib.request.Request(A+'/v1/push/phone',data=json.dumps({'token':'ExponentPushToken[kkkkkkkkkkkkkkkkkkkkkk]'}).encode(),headers={'Content-Type':'application/json','Authorization':'Bearer '+s['access_token']},method='PUT'); ok(urllib.request.urlopen(r).status==200,'a phone can turn alerts on')
    a=ctx(1440,1000); a.goto('http://127.0.0.1:8082/'); a.wait_for_timeout(1200); a.locator('input').first.wait_for()
    for i in a.locator('input').all():
        t=i.get_attribute('type'); i.fill('StrongPass!1' if t=='password' else 'owner@example.com' if t=='email' else 'Luke')
    a.locator('button[type=submit]').first.click(); a.wait_for_timeout(1500); a.goto('http://127.0.0.1:8082/')
    a.get_by_role('link',name='Announcements',exact=True).click(); a.get_by_role('heading',name='Announcements',level=1).wait_for(); a.wait_for_timeout(500)
    ok(a.get_by_role('button',name='Send',exact=True).is_disabled(),'nothing to send yet')
    a.get_by_label('Title').fill('Yoruba lessons are here'); a.get_by_label('Message').last.fill('Open the Library and choose Lessons to read them in Yoruba.')
    a.get_by_role('button',name='Send',exact=True).click(); a.wait_for_timeout(200); a.screenshot(path='/tmp/e2e/n1.png',full_page=True); ok(a.get_by_text("An alert can't be taken back").count()==1,'sending asks first')
    a.get_by_role('button',name='Yes, send it').click(); a.wait_for_timeout(2500)
    got=[json.loads(l) for l in open('/tmp/e2e/expo.jsonl')] if os.path.exists('/tmp/e2e/expo.jsonl') else []
    ok(len(got)==1 and got[0][0].endswith('/push/send') and got[0][1][0]['title']=='Yoruba lessons are here',f'the server sends the phone alert within seconds')
    # schedule tomorrow 03:00 Denver = 11:00 Nigeria
    d=(datetime.datetime.now()+datetime.timedelta(days=2)).strftime('%Y-%m-%d')
    a.get_by_label('Title').fill('Weekend walk'); a.get_by_label('Message').last.fill('Walk with us on Saturday.'); a.get_by_role('button',name='Later').click(); a.locator('input[type=datetime-local]').fill(d+'T15:00'); t=a.locator('main').inner_text(); ok('23:00 in Nigeria' in t,'shows the time in Nigeria')
    a.get_by_role('button',name='Schedule',exact=True).click(); ok(a.get_by_text('People may be asleep').count()==1,'warns when it is night in Nigeria'); a.screenshot(path='/tmp/e2e/n2.png',full_page=True); a.get_by_role('button',name='Yes, schedule it').click(); a.wait_for_timeout(800)
    a.screenshot(path='/tmp/e2e/n3.png',full_page=True); a.get_by_role('button',name='Cancel Weekend walk').click(); a.wait_for_timeout(700); ok('Taken down' in a.locator('main').inner_text(),'a scheduled one can be cancelled')
    g=ctx(390,844); g.goto('http://localhost:8081'); ans=json.loads(open('/tmp/e2e/answers.json').read())
    g.evaluate("([k,v,a])=>{localStorage.setItem(k,v);localStorage.setItem('@workout_app_answers',a)}",['@workout_app_auth',json.dumps({'userId':s['user']['id'],'accessToken':s['access_token'],'refreshToken':s['refresh_token'],'syncAllowed':True,'user':s['user']}),json.dumps(ans)]); g.reload(); g.wait_for_timeout(3500)
    x=g.get_by_text('Yoruba lessons are here').locator('visible=true'); ok(x.count()==1,'the card shows on Today'); g.screenshot(path='/tmp/e2e/n4.png')
    ok(g.get_by_role('button',name='Send news like this to my phone').count()==0,'no phone button on the web')
    l=g.get_by_role('button',name='Later',exact=True).locator('visible=true'); l.count() and l.first.click(); g.wait_for_timeout(900); g.get_by_role('button',name='Got it').locator('visible=true').first.click(); g.wait_for_timeout(700); g.reload(); g.wait_for_timeout(3000); ok(x.count()==0,'closed for good')
    a.get_by_role('link',name='Settings',exact=True).click(); a.wait_for_timeout(600); a.get_by_role('switch',name='Announcements by notification').click(); a.wait_for_timeout(700); a.get_by_role('link',name='Announcements',exact=True).click(); a.wait_for_timeout(700)
    ok(a.get_by_role('button',name='Phone alert and card').is_disabled() and 'switched off in Settings' in a.locator('main').inner_text(),'the switch turns phone alerts off')
    ok(not errs,'no page errors '+str(errs[:3])); print(n,'checks',bad,'failed')
finally:
    for q in ps: q.terminate()
