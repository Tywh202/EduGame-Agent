// Shared DOM/SVG activity view. It renders host events, never infers completed work.
const catalog = {
  recommend_game_type: ['推荐练习方式', 'Recommend a game', '根据知识点和学习目标挑选练习方式', 'Select a practice format for the supplied concepts and learning goal'],
  rule_recommend_game_type: ['按规则推荐练习', 'Choose a game locally', '按本地规则检查课件适合哪种练习', 'Use local rules to select a practice format'],
  design_rpg_plan: ['拟定远征课程', 'Plan expedition lessons', '把选定知识点分配到本卷的学习场景', 'Assign selected concepts to encounters in this volume'],
  rule_design_rpg_plan: ['按规则编排本卷', 'Plan a volume locally', '按本地规则将知识点分组并安排场景', 'Group topics into encounters using local rules'],
  plan_course_lessons: ['编排课件知识点', 'Arrange course topics', '按玩家选择的范围编排讲解和练习', 'Plan lessons and exercises for the selected topics'],
  generate_rpg_config: ['编写远征遭遇', 'Write expedition encounters', '根据课件编写带出处的遭遇题和选项', 'Write encounter questions and choices grounded in course material'],
  rule_generate_rpg_config: ['按资料组装遭遇题', 'Build source-based encounters', '将资料中的知识点与选项编入远征', 'Build encounters using source material and grounded choices'],
  check_rpg_config: ['检查远征题库', 'Check the expedition bank', '核对题目、选项与课件依据', 'Validate encounter questions, options and evidence'],
  validate_rpg_config: ['独立核对遭遇题', 'Review expedition questions', '打乱选项并检查题目的答案', 'Independently check answers with shuffled choices'],
  repair_rpg_config: ['修订远征题目', 'Revise expedition questions', '根据审核记录修订本轮题目', 'Revise items flagged in the preceding review'],
  translate_lesson: ['翻译课程条目', 'Translate lesson entries', '按玩家选择的语言改写资料条目', 'Translate source entries into the chosen language'],
  translate_lesson_offline: ['转换课程用词', 'Localize course terms', '使用已知译名整理本卷课程用词', 'Use available translations for the learner’s language'],
  teach_course_idea: ['编写知识手记', 'Write a study note', '从选定资料提炼一条能在战斗中查阅的讲解', 'Write a source-based explanation for the battle notebook'],
  author_one_course_exercise: ['编写随堂练习', 'Write a course exercise', '围绕当前知识点设计一道练习', 'Write one exercise about the current topic'],
  author_course_lesson: ['编写手记与习题', 'Write a lesson and exercises', '把课程证据转为手记和练习题', 'Turn course evidence into a note and practice exercises'],
  audit_course_evidence: ['核对题目出处', 'Check course evidence', '对照原资料复核题目和解法', 'Compare the questions and solutions against their source'],
  solve_course_exercises: ['独立试做习题', 'Solve course exercises', '在隐藏答案的情况下判断题目与解法', 'Solve the exercises with the answer key hidden'],
  polish_course_wording: ['校订题目用语', 'Edit course wording', '核对题干和讲解是否符合所选语言', 'Review prompts and explanations in the selected language'],
  write_rpg_feedback: ['整理远征反馈', 'Prepare expedition feedback', '根据本轮实战记录编写复习建议', 'Write study advice based on recorded encounter results'],
  rule_write_rpg_feedback: ['按记录整理反馈', 'Prepare local expedition feedback', '按本地规则整理错题与复习建议', 'Prepare study advice from recorded attempts using local rules'],
  parse_course_files: ['读取课件', 'Read course files', '提取可读取的页面与图片', 'Extract readable pages and figures'],
  map_course_units: ['整理章节', 'Organize chapters', '按资料范围划分处理单元', 'Group the supplied material into processing units'],
  read_course_sources: ['读取章节来源', 'Read chapter sources', '读取本章节授权使用的来源', 'Read the sources assigned to this chapter'],
  analyze_course_figure: ['理解课件图示', 'Interpret figures', '读取图中可见的标签、关系与数值', 'Read visible labels, relationships and values'],
  author_course_chapter: ['编写笔记与练习', 'Write notes and practice', '按照学习目标使用已有来源编写内容', 'Write source-grounded content for the learning goal'],
  review_course_chapter: ['审核章节内容', 'Review chapter content', '核查结构、来源、答案与目标适配', 'Check structure, sources, answers and goal suitability'],
  repair_course_chapter: ['修复待改内容', 'Repair flagged content', '根据上一轮审核结果修复指定内容', 'Repair the items flagged by the preceding review'],
  check_course_structure_and_quotes: ['检查结构与引文', 'Check structure and quotations', '核对字段和引文是否符合来源', 'Check required fields and source quotations'],
  blind_solve_course_questions: ['独立作答检查', 'Solve questions independently', '在不提供答案键的情况下检查题目', 'Check questions without supplying the answer key'],
  audit_original_course_evidence: ['核对原始资料', 'Audit original evidence', '对照原文与原图检查内容依据', 'Check content against the original text and figures'],
  build_source_glossary: ['整理本地术语练习', 'Build local glossary practice', '使用资料中的显式术语与定义', 'Use explicit terms and definitions from the material'],
  save_course: ['保存可用课程', 'Save available course', '保存已通过检查的课程与处理记录', 'Save accepted course content and its processing record'],
  read_course_material: ['读取学习资料', 'Read learning material', '提取本次上传资料的文字与图示', 'Extract text and figures from this upload'],
  transcribe_scanned_pages: ['识读扫描内容', 'Read scanned content', '识读已提取图片中的文字', 'Read text in the extracted page images'],
  extract_verified_exam_problems: ['提取试题知识', 'Extract exam knowledge', '整理可核对的题目条件与知识', 'Extract verifiable problem conditions and knowledge'],
  extract_knowledge_points: ['提取知识点', 'Extract knowledge', '从来源中整理可练习的知识', 'Extract practice-ready knowledge from the sources'],
  extract_glossary_pairs: ['提取术语与定义', 'Extract glossary pairs', '按本地规则读取显式定义', 'Read explicit definitions using local rules'],
  analyze_diagram: ['理解资料图示', 'Interpret a diagram', '读取当前图示的可见信息', 'Read observable information in the current figure'],
  verify_sources_and_deduplicate: ['核对来源与去重', 'Verify sources and deduplicate', '筛选有依据且不冲突的知识点', 'Keep sourced knowledge without duplicate or conflicting pairs'],
  design_matching_plan: ['设计本轮方案', 'Design this practice round', '结合基础、目标、难度与选定知识设计方案', 'Use learner level, goal, difficulty and selected knowledge'],
  generate_matching_config: ['生成配对内容', 'Generate matching content', '按照用户已确认的范围生成候选内容', 'Generate candidates within the confirmed scope'],
  validate_matching_config: ['校验配对内容', 'Validate matching content', '检查结构、来源和配对含义', 'Check structure, sources and matching semantics'],
  repair_matching_config: ['修复问题配对', 'Repair flagged pairs', '根据校验结果修改指定配对', 'Repair the pairs flagged by validation'],
  generate_learning_feedback: ['生成学习反馈', 'Write learning feedback', '根据本轮实际记录整理建议', 'Use recorded attempts to prepare learning advice'],
  author_basketball_shots: ['编写篮球题目', 'Write basketball questions', '把选定知识组织为球题和篮板选项', 'Create ball questions and hoop options from selected knowledge'],
  repair_basketball_shots: ['修复篮球题目', 'Repair basketball questions', '根据检查结果修改候选题目', 'Revise candidates using the preceding checks'],
  blind_review_hoops: ['独立检查篮板选项', 'Check hoop options independently', '打乱选项后独立判断题目', 'Independently solve the question with shuffled options'],
  verify_shot_evidence: ['核对篮球题目来源', 'Verify question evidence', '对照原资料核查答案与干扰项', 'Check answers and distractors against the material'],
  render_shot_formulas: ['检查公式显示', 'Check formula rendering', '使用球场公式引擎检查表达式', 'Validate expressions with the court formula renderer'],
  check_output: ['检查结果格式', 'Check output structure', '执行程序侧的数据格式检查', 'Run the host data-contract checks'],
  model_response: ['等待模型响应', 'Waiting for the model', '当前模型请求仍在处理', 'The current model request is being processed'],
};
const stages = {material:['资料读取','Material'],planning:['方案设计','Plan'],generation:['题目生成','Generation'],
  feedback:['学习反馈','Feedback'],parsing:['文件读取','Files'],mapping:['章节整理','Chapters'],
  authoring:['内容编写与检查','Authoring and checks'],compiling:['课程保存','Save'],validating:['格式校验','Validation']};
const counts = {files:['文件','Files'],pages:['页或节','Pages / sections'],sources:['来源','Sources'],images:['图示','Figures'],
  knowledge_count:['知识点','Knowledge points'],node_count:['候选知识点','Candidate topics'],question_count:['题目','Questions'],
  selected_count:['选定知识','Selected topics'],accepted_nodes:['通过的知识点','Accepted topics'],failed_nodes:['待改知识点','Flagged topics'],
  actual_pair_count:['配对数','Pairs'],candidate_pair_count:['候选配对','Candidate pairs'],repair_count:['修复轮次','Repair rounds'],
  issue_count:['问题数','Issues'],reviews_count:['检查项','Checks'],warnings_count:['提示数','Notices'],
  chapters_requested:['候选章节','Candidate chapters'],chapters_published:['发布章节','Published chapters'],
  nodes_published:['发布知识点','Published topics'],questions_published:['发布题目','Published questions']};
const reasons = {no_images:['该范围没有可分析图像','No figures to analyze in this scope'],
  offline_image_not_analyzed:['本轮未启用图像分析','Image analysis is not enabled for this run'],
  model_output_truncated:['模型输出未完整结束','The model output was truncated'],
  invalid_repair_scope:['修复结果超出了指定范围','The repair did not match the requested scope'],
  invalid_source_reference:['来源引用未通过检查','Source references did not pass checks'],
  question_review_failed:['题目需要修订','Questions require revision'],
  profile_mismatch:['内容与学习目标不符','Content does not match the learning goal'],
  source_audit_failed:['内容依据未通过检查','Source evidence did not pass checks'],
  missing_tool_call:['模型未返回要求的工具调用','The model did not return the required tool call'],
  request_budget_exhausted:['本次模型请求额度已用完','The request budget has been used'],
  model_timeout:['等待模型超时','The model request timed out'],
  model_unavailable:['模型服务未完成请求','The model service did not complete the request'],
  interrupted:['任务已中断','The task was interrupted']};
const terminal = new Set(['completed','failed','awaiting_confirmation']);
const active = new Set(['running','waiting']);
const text = (pair, lang) => pair?.[lang === 'en' ? 1 : 0] || '';
const label = (tool, lang) => text(catalog[tool] || ['处理步骤','Processing step'], lang);
const purpose = (tool, lang) => text(catalog[tool]?.slice(2) || ['执行已记录的处理步骤','Execute the recorded processing step'], lang);
function condition(row, lang) {
  const tool = row.tool;
  let pair;
  if (row.state === 'skipped') pair = ['本步骤的执行条件未满足，已跳过','The condition for this step was not met; it was skipped'];
  else if (tool.includes('repair')) pair = ['上一轮检查指出了需要修订的内容','The preceding checks identified content requiring revision'];
  else if (['analyze_course_figure','analyze_diagram','transcribe_scanned_pages'].includes(tool)) pair = ['当前资料范围包含需要识读的图像','The current source scope includes images to interpret'];
  else if (tool === 'design_matching_plan') pair = ['资料已整理，使用本轮学习目标与练习设置','Material is available with this round’s learning goal and settings'];
  else if (tool === 'generate_learning_feedback') pair = ['本轮已结束，可以读取实际作答记录','The round has ended and recorded attempts are available'];
  else if (/review|audit|verify|validate|check|render/.test(tool)) pair = ['已有候选内容，需要执行这项检查','Candidate content is available and requires this check'];
  else if (tool === 'save_course') pair = ['已筛出可发布内容，保存课程与进度','Publishable content is available to save with its progress'];
  else if (/author|generate/.test(tool)) pair = ['来源与生成范围已准备好，可以编写候选内容','Sources and generation scope are ready for candidate authoring'];
  else pair = ['后续处理需要本步骤提供资料或结构化结果','The next processing steps need this material or structured result'];
  return text(pair,lang);
}

export function summarizeActivity(summary = {}, lang = 'zh') {
  const parts = Object.entries(counts).filter(([key]) => Number.isInteger(summary[key])).map(([key, pair]) => `${text(pair,lang)} ${summary[key]}`);
  if (typeof summary.passed === 'boolean') parts.push(summary.passed ? text(['检查通过','Checks passed'],lang) : text(['需要修订','Needs revision'],lang));
  if (summary.semantic_checked === true) parts.push(text(['已执行语义检查','Semantic check performed'],lang));
  for (const code of summary.issue_codes || []) if (reasons[code]) parts.push(text(reasons[code],lang));
  return parts.join(' / ');
}

export function collectActivity(jobs = []) {
  const spans = new Map();
  const legacy = [];
  for (const [order, job] of jobs.entries()) {
    const stream = job.job_id || job.campaign_id || String(order);
    const events = [...(job.activity_events || [])].sort((a,b) => a.seq - b.seq);
    for (const event of events) {
      if (!event.span_id) continue;
      const key = stream + ':' + event.span_id;
      const old = spans.get(key);
      if (old && (event.seq || 0) < old.seq) continue;
      const row = {...old, ...event, key, stream, order, jobStatus:job.status, start_ms:old?.start_ms ?? event.at_ms};
      if (active.has(row.state) && terminal.has(job.status)) row.state = 'interrupted';
      spans.set(key,row);
    }
    const history = job.legacy_tool_calls ?? (events.length ? [] : job.tool_calls || []);
    for (const [index, call] of history.entries()) legacy.push({...call,key:stream+':legacy:'+index});
  }
  return {spans:[...spans.values()],legacy};
}

function element(tag, cls, content) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (content !== undefined) node.textContent = content;
  return node;
}
function stateText(row, lang) {
  if (row.state === 'succeeded' && row.summary?.passed === false) return text(['执行完成 / 需要修订','Executed / Needs revision'],lang);
  return text(({running:['正在执行','Running'],waiting:['等待响应','Waiting'],succeeded:['执行完成','Executed'],failed:['执行失败','Failed'],skipped:['已跳过','Skipped'],interrupted:['已中断','Interrupted']})[row.state] || ['等待执行','Pending'],lang);
}
function duration(row) {
  const ms = active.has(row.state) ? Math.max(0, Date.now() - (row.start_ms || Date.now())) : row.duration_ms;
  return ms == null ? '' : `${(ms / 1000).toFixed(ms < 10000 ? 1 : 0)} s`;
}

export function createActivityView(root, {theme = 'studio'} = {}) {
  const mountedAt = Date.now();
  root.classList.add('tool-activity');
  root.dataset.theme = theme;
  root.dataset.activityView = '';
  const top = element('div','activity-compact');
  const beacon = element('span','activity-beacon');
  beacon.setAttribute('aria-hidden','true');
  const info = element('div','activity-info');
  const eyebrow = element('div','activity-eyebrow');
  const headline = element('strong','activity-headline');
  headline.setAttribute('role','status');
  const detail = element('p','activity-description');
  const latest = element('p','activity-latest');
  info.append(eyebrow,headline,detail,latest);
  const timer = element('span','activity-clock');
  top.append(beacon,info,timer);
  const disclosure = element('details','activity-details');
  const toggle = element('summary');
  const controls = element('div','activity-controls');
  const filter = element('select','activity-filter');
  const legend = element('span','activity-legend');
  controls.append(filter,legend);
  const flow = element('div','activity-flow');
  const hub = element('div','activity-hub');
  const hubIcon = element('span','activity-hub-icon','◈');
  hubIcon.setAttribute('aria-hidden','true');
  const hubTitle = element('strong');
  const hubText = element('small');
  hub.append(hubIcon,hubTitle,hubText);
  const lane = element('div','activity-lanes');
  flow.append(hub,lane);
  const history = element('div','activity-history');
  const limitNote = element('p','activity-legend');
  disclosure.append(toggle,controls,flow,history,limitNote);
  root.replaceChildren(top,disclosure);
  const cards = new Map(), groups = new Map();
  let previous = new Map(), primed = false, lastData = {}, currentRow = null;
  const tick = setInterval(() => {
    if (!root.isConnected) { clearInterval(tick); return; }
    timer.textContent = currentRow ? duration(currentRow) : '';
    for (const {row,clock} of cards.values()) if (active.has(row.state)) clock.textContent = duration(row);
  },1000);
  filter.addEventListener('change', () => applyFilter());
  function applyFilter() {
    for (const [key, group] of groups) group.hidden = filter.value !== 'all' && key !== filter.value;
  }
  function update({jobs = [],lang = 'zh',historical = false} = {}) {
    lastData = {jobs,lang,historical};
    const data = collectActivity(jobs);
    const rows = data.spans;
    const tools = rows.filter(row => row.kind === 'tool');
    const liveRows = rows.filter(row => active.has(row.state)).sort((a,b)=>a.order-b.order || a.seq-b.seq);
    const ended = tools.filter(row => !active.has(row.state));
    currentRow = liveRows.at(-1) || null;
    const last = ended.filter(row => row.state !== 'skipped').sort((a,b)=>a.order-b.order || a.seq-b.seq).at(-1);
    const job = jobs.at(-1);
    const waitingConfirm = job?.status === 'awaiting_confirmation';
    const offline = jobs.length && jobs.every(j => ['offline','demo'].includes(j.mode || j.activity_events?.[0]?.mode));
    root.dataset.state = job?.status === 'failed' ? 'failed' : liveRows.length ? 'running' : waitingConfirm ? 'waiting' : 'idle';
    eyebrow.textContent = text(offline ? ['本地处理记录','LOCAL ACTIVITY'] : ['工具执行过程','TOOL ACTIVITY'],lang);
    const parent = currentRow?.parent_span_id && rows.find(r => r.stream === currentRow.stream && r.span_id === currentRow.parent_span_id);
    headline.textContent = currentRow ? `${label(currentRow.tool,lang)}${parent ? ' / ' + label(parent.tool,lang) : ''}` :
      text(waitingConfirm ? ['等待你确认练习方案','Waiting for your plan confirmation'] : job?.status === 'failed' ? ['本次处理已停止','Processing stopped'] : job?.status === 'completed' ? ['本次处理已结束','Processing finished'] : data.legacy.length ? ['已有历史执行记录','Historical processing record'] : ['等待处理事件','Waiting for processing events'],lang);
    const chapters = new Set(liveRows.map(r=>r.chapter).filter(Boolean)).size;
    detail.textContent = (currentRow ? purpose(parent?.tool || currentRow.tool,lang) : waitingConfirm ? text(['确认后才会开始生成题目','Question generation begins after confirmation'],lang) : text(['展开查看工具用途、输入范围与返回结果','Expand to inspect tools, input scope and returned results'],lang)) +
      (chapters > 1 ? text([` / ${chapters} 个章节同时处理`,` / ${chapters} chapters in progress`],lang) : '');
    latest.textContent = last ? `${text(['最近结果','Latest result'],lang)} / ${label(last.tool,lang)}: ${summarizeActivity(last.summary,lang) || stateText(last,lang)}` : '';
    latest.hidden = !last;
    timer.textContent = currentRow ? duration(currentRow) : '';
    toggle.textContent = text(['查看调用流程与结果','View calls and results'],lang) + ` (${tools.length + data.legacy.length})`;
    hubTitle.textContent = text(offline ? ['本地规则','Local rules'] : ['学习 Agent','Learning agent'],lang);
    hubText.textContent = text(['调用 → 工具 → 返回','Call → Tool → Return'],lang);
    hub.dataset.waiting = String(liveRows.some(r=>r.kind === 'model'));
    filter.setAttribute('aria-label',text(['按章节或阶段查看','Filter by chapter or stage'],lang));
    legend.textContent = text(['执行完成 ≠ 内容审核通过','Executed ≠ content approved'],lang);
    const wantedGroups = new Map();
    for (const row of tools) {
      const groupKey = `${row.stream}:${row.chapter ? 'chapter:'+row.chapter : row.stage || 'workflow'}`;
      const groupLabel = row.chapter ? text([`章节 ${row.chapter}`,`Chapter ${row.chapter}`],lang) : text(stages[row.stage] || ['处理流程','Workflow'],lang);
      wantedGroups.set(groupKey,groupLabel);
      if (!groups.has(groupKey)) {
        const group = element('section','activity-group');
        group.append(element('h4'));
        groups.set(groupKey,group); lane.append(group);
      }
      const group = groups.get(groupKey);
      group.firstChild.textContent = groupLabel;
      let card = cards.get(row.key);
      if (!card) {
        const node = element('article','activity-node');
        node.dataset.spanId = row.span_id;
        const wire = document.createElementNS('http://www.w3.org/2000/svg','svg');
        wire.setAttribute('viewBox','0 0 32 56'); wire.classList.add('activity-wire'); wire.setAttribute('aria-hidden','true');
        wire.innerHTML = '<path class="activity-call" d="M1 15H28m-5-4 5 4-5 4"/><path class="activity-return" d="M28 40H1m5-4-5 4 5 4"/>';
        const cardBody = element('div','activity-node-body');
        const line = element('div','activity-node-title');
        const title = element('strong'), state = element('span','activity-state'), clock = element('small','activity-clock');
        line.append(title,state,clock);
        const description = element('p','activity-node-purpose');
        const result = element('p','activity-result');
        const more = element('details','activity-node-details');
        const moreToggle = element('summary'), scope = element('p'), origin = element('p'), reason = element('p'), code = element('code');
        more.append(moreToggle,origin,scope,reason,code);
        cardBody.append(line,description,result,more); node.append(wire,cardBody); group.append(node);
        card = {node,title,state,clock,description,result,moreToggle,scope,origin,reason,code}; cards.set(row.key,card);
      }
      card.row = row;
      card.node.dataset.state = row.state;
      card.node.dataset.repair = String(row.tool.includes('repair'));
      card.node.dataset.nested = String(Boolean(row.parent_span_id));
      card.title.textContent = label(row.tool,lang);
      card.state.textContent = stateText(row,lang);
      card.clock.textContent = duration(row);
      card.description.textContent = purpose(row.tool,lang);
      card.result.textContent = summarizeActivity(row.summary,lang) || (row.code ? text(reasons[row.code] || ['本步骤未完成；可查看任务提示','This step did not finish; check the task message'],lang) : active.has(row.state) ? text(['结果尚未返回','Result pending'],lang) : text(['没有额外的公开结果摘要','No additional public result summary'],lang));
      card.moreToggle.textContent = text(['输入范围与执行条件','Input scope and execution context'],lang);
      card.scope.textContent = text(['输入范围：','Input scope: '],lang) + (summarizeActivity(row.input,lang) || text(['当前任务绑定的资料与设置','Material and settings bound to this task'],lang));
      const originText = row.mode !== 'live' ? text(['本地程序执行','Local program step'],lang) : row.origin === 'model' ? text(['模型发起工具调用','Tool call issued by the model'],lang) : text(['程序安排的处理步骤','Host-scheduled processing step'],lang);
      card.origin.textContent = originText + (row.repair_round ? text([` / 修复第 ${row.repair_round} 轮`,` / Repair round ${row.repair_round}`],lang) : '');
      card.reason.textContent = text(['执行条件：','Execution context: '],lang) + condition(row,lang);
      card.code.textContent = row.tool;
      const old = previous.get(row.key);
      if (primed && !historical && row.at_ms >= mountedAt && !active.has(row.state) && row.state !== 'skipped' && (!old || active.has(old.state))) {
        card.node.classList.add('activity-returned');
        card.node.addEventListener('animationend',()=>card.node.classList.remove('activity-returned'),{once:true});
      }
    }
    for (const [key,card] of cards) if (!tools.some(r=>r.key===key)) { card.node.remove(); cards.delete(key); }
    for (const [key,group] of groups) if (!wantedGroups.has(key)) { group.remove(); groups.delete(key); }
    const selected = filter.value || 'all';
    const options = [['all',text(['全部流程','All steps'],lang)],...wantedGroups.entries()];
    const signature = JSON.stringify(options);
    if (filter.dataset.options !== signature) {
      filter.replaceChildren(...options.map(([value,title])=>{const opt=element('option','',title); opt.value=value; return opt;}));
      filter.dataset.options = signature;
      filter.value = options.some(([value])=>value===selected) ? selected : 'all';
    }
    applyFilter();
    flow.hidden = !tools.length; controls.hidden = !tools.length;
    history.replaceChildren(); history.hidden = !data.legacy.length;
    limitNote.hidden = !jobs.some(j=>(j.activity_events || []).length >= 2400);
    limitNote.textContent = text(['记录已达显示上限；请结合任务最终结果查看。','The activity record reached its display limit. Check the final task result.'],lang);
    if (data.legacy.length) {
      history.append(element('p','',text(['旧版静态记录：未保存实时事件，不回放动画。','Legacy static record: real-time events were not saved.'],lang)));
      const list=element('ul');
      for(const call of data.legacy) list.append(element('li','',`${label(call.name,lang)} / ${text(call.status==='ok'?['执行完成','Executed']:['执行失败','Failed'],lang)} / ${(Number(call.duration_ms||0)/1000).toFixed(1)} s`));
      history.append(list);
    }
    previous = new Map(rows.map(row=>[row.key,row])); primed = true;
  }
  return {update, refresh:()=>update(lastData), destroy:()=>clearInterval(tick)};
}
