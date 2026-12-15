import {createActivityView} from '../../js/tool-activity.js';
import {parsePages} from '../../js/utils.js';

const copy = {
  ledger:['工具手札','Tool journal'], close:['合上','Close'], material:['当前课程','Current course'],
  history:['中国历史','Chinese history'], custom:['自选课件','Your course'], choose:['选择课程资料','Choose course files'],
  recent:['上次编制的课程','Last prepared course'], useRecent:['使用上次编制的课程 →','Use last prepared course →'],
  log:['工具调用记录','Tool activity'], pages:['PDF 页码（可选）','PDF pages (optional)'],
  difficulty:['题目难度','Question difficulty'], easy:['入门','Easy'], medium:['标准','Standard'], hard:['进阶','Hard'],
  generate:['编制手册与试题','Build notes and questions'], resume:['继续编制','Resume preparation'],
  discard:['放弃本次编制','Discard unfinished build'], use:['使用这份课件 →','Use this course →'],
  builtin:['内置课程已备好。上传自己的资料后，可以在这里查看每次工具调用及结果。','The built-in course is ready. Upload your own material to see each tool call and its result.'],
  empty:['这份课程没有保存调用记录。','This course has no saved tool records.'],
  waiting:['正在等候第一条执行记录。','Waiting for the first recorded step.'],
  noEvents:['本次任务尚未返回工具记录。','This task has not returned any tool records yet.'],
  loading:['正在读取课程记录…','Loading the course record…'], loadError:['暂时无法读取这份课程的记录。','The course record could not be loaded.'],
  reload:['重新读取','Try again'], running:['正在编制…','Preparing…'], ready:['手册与试题已备好。','Your notes and questions are ready.'],
  pick:['请先选择课程资料。','Choose course files first.'], limit:['每次最多选择八份资料。','Choose up to eight files.'],
  reselect:['请重新选择上次使用的原文件，或放弃本次编制后选择新资料。','Reselect the original files to resume, or discard this build to use different material.'],
  failure:['课程编制失败，可以重试。','Course preparation failed. You can retry.'],
  source:['读取资料','Reading sources'], book:['编制章节','Building chapters'], depart:['装入远征','Preparing the expedition'],
  pending:['有一份课件正在准备。','A course is being prepared.'], uploadSite:['打开课件工作台','Open course studio'],
};

export function createCourseDesk({session,locale,externalUpload}) {
  const get=id=>document.getElementById(id);
  const dialog=get('chronicle-desk'), launcher=get('chronicle-workbench'), files=get('chronicle-files');
  const form=get('desk-course-form'), progress=get('desk-progress'), empty=get('desk-empty');
  const host=get('chronicle-activity'), generate=get('chronicle-generate'), use=get('chronicle-use-course');
  const jobs=new Map();
  let activity, provision, draft, busy=false, inspecting=false, failure=false;
  let workingName='', readySession='', readyName='', readyLocale='', historyKey='', revision=0, step=null, problem='';
  const t=key=>copy[key][locale()==='en'?1:0];
  const selectedNames=()=>Array.from(files.files,file=>file.name);
  const recorded=()=>[...jobs.values()].some(j=>j.activity_events?.length || j.tool_calls?.length);
  let recent=null, bookmarkLocale='';
  const bookmarkKey=lang=>'l2g.chronicle.last-course.'+lang;
  const visibleRecent=()=>!busy&&!workingName&&!draft && recent && recent.id!==session && (!session || recent.from===session) ? recent.id : '';
  const archiveId=()=>readySession || session || visibleRecent();
  const currentName=()=>readyName || (session?t('custom'):visibleRecent()?t('recent'):t('history'));
  function syncBookmark(){
    if(externalUpload || bookmarkLocale===locale() || busy)return;
    bookmarkLocale=locale();
    readySession='';readyName='';workingName='';historyKey='';problem='';draft=null;
    inspecting=false;failure=false;++revision;jobs.clear();recent=null;
    try{
      const entry=JSON.parse(sessionStorage.getItem(bookmarkKey(bookmarkLocale)));
      if(typeof entry?.id==='string' && entry.id.length>0 && entry.id.length<=160)recent=entry;
    }catch{ /* Storage may be unavailable in a private window. */ }
  }

  function renderLog(historical=true){
    const hasEvents=recorded();
    empty.hidden=hasEvents;
    host.hidden=!hasEvents;
    get('desk-load-again').hidden=!failure||busy;
    if(hasEvents){
      activity??=createActivityView(host,{theme:'lantern'});
      if(!host.dataset.expanded){host.querySelector('.activity-details').open=true;host.dataset.expanded='true';}
      activity.update({jobs:[...jobs.values()],lang:locale(),historical});
    }else{
      const key=failure?'loadError':inspecting?'loading':busy?'waiting':archiveId()?'empty':workingName?'noEvents':'builtin';
      get('desk-empty-copy').textContent=t(key);
    }
  }
  function renderControls(){
    get('desk-cover-source').textContent=busy?t('running'):readySession?t('ready'):currentName();
    const names=selectedNames();
    const selected=(names.length?names:draft?.names?.map(row=>row[0])||[]).join(' / ');
    const displayed=workingName||currentName();
    get('desk-course-name').textContent=displayed;
    get('desk-filenames').textContent=selected===displayed?'':selected;
    get('desk-page-row').hidden=externalUpload || (names.length!==1 || !/\.pdf$/i.test(names[0])) && !draft?.pages?.length;
    files.disabled=busy;
    get('desk-level').disabled=busy||Boolean(draft);
    get('desk-pages').disabled=busy||Boolean(draft);
    get('desk-reset').hidden=busy||!draft;
    generate.disabled=busy;
    const languageSwitch=get('chronicle-language');if(languageSwitch)languageSwitch.disabled=busy;
    generate.textContent=t(busy?'running':externalUpload?'uploadSite':draft?'resume':'generate');
    const useId=readySession||visibleRecent();
    use.hidden=!useId;use.textContent=t(readySession?'use':'useRecent');
    if(useId){
      const address=new URL(location.href);
      address.search='';
      address.searchParams.set('session',useId);
      address.searchParams.set('lang',readySession?readyLocale:locale());
      address.searchParams.set('menu','1');
      use.href=address.href;
    }
    progress.dataset.error=String(Boolean(problem));
    progress.textContent=problem || (busy&&step ? t(step.key)+'　'+step.index+' / '+step.count :readySession?t('ready'):draft?t('pending'):'');
  }
  function localize(){
    syncBookmark();
    document.querySelectorAll('[data-desk-label]').forEach(el=>{el.textContent=t(el.dataset.deskLabel);});
    renderControls();
    if(dialog.open)renderLog();
  }
  async function loadHistory(id){
    const stamp=++revision;
    inspecting=true;failure=false;renderLog();
    try{
      const r=await fetch('/EduGame-Agent/rpg/expeditions/'+encodeURIComponent(id)+'/story-activity',{cache:'no-store'});
      if(!r.ok)throw Error('history');
      const data=await r.json();
      if(!Array.isArray(data.jobs))throw Error('history');
      if(stamp!==revision)return;
      jobs.clear();
      for(const job of data.jobs)jobs.set(job.job_id,job);
      historyKey=id;
    }catch{
      if(stamp===revision)failure=true;
    }finally{
      if(stamp===revision){inspecting=false;renderLog();}
    }
  }
  async function open(upload=false){
    if(upload&&externalUpload){location.assign(externalUpload);return;}
    localize();
    if(!dialog.open)dialog.showModal();
    (upload&&!externalUpload?files:dialog.querySelector('.desk-close')).focus({preventScroll:true});
    if(!externalUpload){
      try{
        provision??=await import('../world/provision.js');
        draft=provision.savedBuild(locale(),'chronicle');
        if(draft){get('desk-level').value=draft.difficulty;get('desk-pages').value=(draft.pages||[]).join(', ');}
      }catch{problem=t('failure');}
    }
    renderControls();
    const id=archiveId();
    if(id && id!==historyKey && !busy && !problem && !inspecting)await loadHistory(id);
    else renderLog();
  }
  async function prepare(event){
    event.preventDefault();
    if(busy)return;
    if(externalUpload){location.assign(externalUpload);return;}
    problem='';
    if(!draft&&!files.files.length)problem=t('pick');
    if(files.files.length>8)problem=t('limit');
    let pages=[];
    try{if(!get('desk-page-row').hidden)pages=parsePages(get('desk-pages').value,80);}
    catch(error){problem=error.message;}
    if(problem){renderControls();return;}
    const language=locale();
    ++revision;
    inspecting=false;failure=false;historyKey='';readySession='';readyName='';step=null;busy=true;
    const names=selectedNames().length?selectedNames():draft?.names?.map(row=>row[0])||[];
    workingName=names.join(' / ');
    jobs.clear();renderControls();renderLog(false);
    try{
      provision??=await import('../world/provision.js');
      const next=await provision.commission({
        scope:'chronicle',files:Array.from(files.files),pages,role:'vanguard',locale:language,difficulty:get('desk-level').value,
        onStep(key,index,count){step={key,index,count};renderControls();},
        onJob(job){jobs.set(job.job_id,job);renderLog(false);},
      });
      readySession=next.session_id;readyName=workingName;workingName='';readyLocale=language;
      recent={id:readySession,from:session};
      try{sessionStorage.setItem(bookmarkKey(language),JSON.stringify(recent));}catch{ /* The link remains usable. */ }
    }catch(error){
      problem=error.message==='RESELECT_FILES'?t('reselect'):error.code?error.message:t('failure');
    }finally{
      busy=false;draft=provision?.savedBuild(language,'chronicle');renderControls();renderLog();
    }
    if(readySession)await loadHistory(readySession);
  }
  launcher.addEventListener('click',()=>open());
  dialog.querySelector('.desk-close').addEventListener('click',()=>dialog.close());
  get('desk-load-again').addEventListener('click',()=>loadHistory(archiveId()));
  files.addEventListener('change',()=>{problem='';if(!draft)get('desk-pages').value='';renderControls();});
  get('desk-reset').addEventListener('click',()=>{
    provision.discardBuild(locale(),'chronicle');draft=null;problem='';workingName='';files.value='';get('desk-pages').value='';
    jobs.clear();renderControls();
    if(archiveId())void loadHistory(archiveId());else renderLog();
  });
  form.addEventListener('submit',prepare);
  if(externalUpload){
    for(const selector of ['.desk-file-field','.desk-formats','#desk-level-row'])form.querySelector(selector).hidden=true;
  }
  return {open,localize};
}
