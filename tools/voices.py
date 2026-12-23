"""Record the lines in src/vo/lines.js with ElevenLabs. Spends credits (about 1 per character).
python3 tools/voices.py            records only lines with no file yet
python3 tools/voices.py a1 f3      records these again
python3 tools/voices.py master     makes the small files again from raw/vo (free)
python3 tools/voices.py check      listens back with speech-to-text and lists lines that differ from the screen
The key is read from .env (git-ignored) as ELEVENLABS_API_KEY and never printed. Needs ffmpeg."""
import sys,re,os,json,subprocess,difflib,urllib.request as U,urllib.error
from concurrent.futures import ThreadPoolExecutor
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); RAW=R+'/raw/vo'; OUT=R+'/src/assets'
KEY=re.search(r'^ELEVENLABS_API_KEY=(\S+)',open(R+'/.env').read(),re.M).group(1)
LINES=re.findall(r"\['(\w+)', '([^']+)', '([^']*)', '([^']+)'\]",open(R+'/src/vo/lines.js').read())
CAST={'Abbu':('5rR8D4LXIhQAry0agfx4','Krishna Prakash'),'Sushila-ji':('unOLncGEZHyisV6yF1a5','Aakancha'),'Mrs Verma':('uWbx9QiUmDAVk3uWEp25','Shilpa'),
      'Kamal':('0fG9G8SOloOw7kMp3Ijj','Kumar'),'The Pradhan':('mns5K1FhCnNocEbmYxhJ','Vishal'),'Farida':('ch9J8IB6HKlEHQaWQFdk','Surabhi')}
# Acting tags for the v3 model. They are not spoken and never shown.
TAG={'a1':'[elderly, soft, in quiet wonder]','a2':'[warm, amused]','a3':'[matter-of-fact]','b1':'[lowering voice, conspiratorial]','b2':'[practical]','c1':'[proud]','c2':'[explaining gently]','c3':'[firm]','c4':'[inviting]',
     'c5':'[elderly, challenging]','c6':'[tired, whispering]','d1':'[patient]','d2':'[a little proud]','d3':'[curious]','e1':'[calling a meeting to order]','e2':'[dry, interrupting]','e3':'[firm, calm]','e4':'[unimpressed]','e5':'[grudging respect]',
     'e6':'[elderly, sharp, amused]','e7':'[elderly, warming up]','e8':'[dry]','f1':'[official, unhurried]','f2':'[official]','f5':'[explaining slowly and clearly]','f3':'[elderly, small frightened voice]','f4':'[hopeful]','g1':'[brisk]','g2':'[serious, kind]','g3':'[final]','g4':'[gentle]','h1':'[quietly excited]','h2':'[elderly, smiling, tender]','h3':'[warm]',
     'n1':'[elderly, polite]','n2':'[tired, exasperated]','n3':'[worried, polite]','n4':'[dry]','l1':'[elderly, dignified, reading aloud]','l2':'[tired, soft, reading aloud]','l3':'[worried, warm, reading aloud]','l4':'[dry, businesslike, reading aloud]'}
# Lines written differently for the voice so key words come out clearly. The screen text stays the same.
SAY={'g3':'That... is the BELL. Decide with the evidence you have.'}
def post(url,body,typ,q=''):
    try: return U.urlopen(U.Request('https://api.elevenlabs.io'+url+q,body,{'xi-api-key':KEY,'Content-Type':typ}),timeout=90).read()
    except urllib.error.HTTPError as e: raise SystemExit(f'{url} {e.code} {e.read().decode()[:300]}')
def rec(l):
    i,who,_,text=l; b=json.dumps({'text':f'{TAG.get(i,"")} {SAY.get(i,text)}'.strip(),'model_id':'eleven_v3','language_code':'en','voice_settings':{'stability':0.5,'similarity_boost':0.8}}).encode()
    open(f'{RAW}/{i}.mp3','wb').write(post('/v1/text-to-speech/'+CAST[who][0],b,'application/json','?output_format=mp3_44100_128')); master(i)
def master(i):
    # trim silence at both ends, bring every voice to the same loudness, save small
    t='silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.05'
    af=f'{t},areverse,{t},areverse,highpass=f=70,loudnorm=I=-18:TP=-2:LRA=9,apad=pad_dur=0.12'
    subprocess.run(['ffmpeg','-y','-v','error','-i',f'{RAW}/{i}.mp3','-af',af,'-ac','1','-ar','32000','-b:a','40k','-map_metadata','-1',f'{OUT}/vo_{i}.mp3'],check=True)
def norm(s): return re.sub(r'[^a-z0-9 ]','',s.lower().replace('-',' ').replace('’','')).split()
def hear(l):
    i,_,_,text=l; B='xXvoXx'; f=open(f'{OUT}/vo_{i}.mp3','rb').read()
    body=''.join(f'--{B}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n' for k,v in(('model_id','scribe_v2'),('language_code','en'),('tag_audio_events','false'))).encode()+f'--{B}\r\nContent-Disposition: form-data; name="file"; filename="a.mp3"\r\nContent-Type: audio/mpeg\r\n\r\n'.encode()+f+f'\r\n--{B}--\r\n'.encode()
    h=json.loads(post('/v1/speech-to-text',body,'multipart/form-data; boundary='+B))['text']; return i,difflib.SequenceMatcher(None,norm(text),norm(h)).ratio(),text,h
if __name__=='__main__':
    a=sys.argv[1:]; os.makedirs(RAW,exist_ok=True)
    if a[:1]==['check']:
        LINES=[l for l in LINES if not a[1:] or l[0] in a[1:]]
        with ThreadPoolExecutor(4) as p:
            for i,r,t,h in p.map(hear,LINES): print(f'{i} {r:.2f}'+('' if r==1 else f'\n   screen: {t}\n   heard:  {h}'))
    elif a==['master']:
        with ThreadPoolExecutor(6) as p: list(p.map(lambda l:master(l[0]),LINES))
    else:
        todo=[l for l in LINES if (l[0] in a if a else not os.path.exists(f'{OUT}/vo_{l[0]}.mp3'))]; print(len(todo),'lines,',sum(len(l[3]) for l in todo),'characters')
        with ThreadPoolExecutor(3) as p: list(p.map(rec,todo))
        print('done')
