"""LifeSync landing and invitation browser tests. Local fixtures only."""
from playwright.sync_api import sync_playwright
import os
from time import time
local='http://127.0.0.1:4194'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
 p=b.new_page(viewport={'width':1440,'height':950},service_workers='block')
 p.set_default_timeout(6500)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 state='tester'
 def join(r):
  d=r.request.post_data_json
  assert d['invitation']=='d'*48
  if d['action']=='join':
   assert d['username']=='guest_a'
   return r.fulfill(json={'status':'created'})
  r.fulfill(json={'status':state})
 p.route('**/functions/v1/lifesync-join',join)
 def signin(r):
  assert r.request.post_data_json['email']=='guest_a@pilot.lifesync.invalid'
  r.fulfill(json={'access_token':'fixture','refresh_token':'fixture','expires_in':3600,'expires_at':int(time())+3600,'token_type':'bearer','user':{'id':'tester'}})
 p.route('**/auth/v1/token*',signin)
 p.route('**/rest/v1/rpc/lifesync',lambda r:r.fulfill(json={'admin':False,'seat':2,'settings':None}))
 p.goto(local+'/#invite='+'d'*48)
 p.wait_for_selector('.tour')
 assert 'invite' not in p.url
 p.evaluate("document.querySelectorAll('.tour img[src*=\"tour\"]').forEach(i=>i.loading='eager')")
 p.wait_for_function("Array.from(document.querySelectorAll('.tour img[src*=\"tour\"]')).every(i=>i.complete && i.naturalWidth>0)")
 assert p.evaluate("new Set(Array.from(document.querySelectorAll('.tour img[src*=\"tour\"]')).map(i=>i.src)).size")==21
 for w,h in [(1440,950),(390,844),(768,1024),(320,640),(280,650),(1120,840)]:
  p.set_viewport_size({'width':w,'height':h})
  p.wait_for_timeout(160)
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  if os.getenv('TOUR_SCREENSHOTS'):p.screenshot(path='/tmp/ls-tour-'+str(w)+'.jpg')
 p.locator('.story').first.click()
 p.get_by_role('button',name='Next feature').click()
 assert p.locator('dialog h2').inner_text()=='Sleep'
 p.keyboard.press('Escape')
 p.locator('.foodTabs button').last.click()
 assert 'servings' in p.locator('.foodText').inner_text()
 p.set_viewport_size({'width':375,'height':810})
 p.locator('.tourActions a').first.click()
 p.locator('input[name=username]').wait_for()
 if os.getenv('TOUR_SCREENSHOTS'):p.screenshot(path='/tmp/ls-tour-start.jpg')
 for val,label in [('full','Invite fully used'),('admin','Administrator invitation'),('tester','Get full access')]:
  state=val
  p.reload()
  p.get_by_text(label,exact=False).first.wait_for()
 p.fill('[name=username]','Guest_A')
 p.fill('[name=password]','Iridescent test fixture')
 p.fill('[name=confirm]','Mismatch fixture')
 p.locator('form .btn').click()
 p.get_by_text('The passwords must match.').wait_for()
 p.fill('[name=confirm]','Iridescent test fixture')
 p.locator('form .btn').click()
 p.wait_for_url('**/app')
 assert not errors,errors
 print('21 illustrations, navigation, member/admin/full states, password validation, sign-in and redirect passed')
 b.close()
