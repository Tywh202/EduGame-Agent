import { getLocale } from './locale.js';

// Only registered interface phrases are translated. Course passages, filenames,
// code, equations and model citations are kept in the learner's source language.
const english = new Map(
  Object.entries({
    '把课件变成有来源的配对练习，再根据自己的学习记录复习。':
      'Build matching practice from course material, then review your own progress.',
    'EduGame Agent 学习配对工作室': 'EduGame Agent Matching Studio',
    '第一人称视角下的篮球训练馆，篮板上显示着本轮可选的答案': 'A first-person view of the gym, with possible answers displayed on the backboards',
    '打开独立球场 ↗': 'Open a separate court ↗',
    '正在准备篮球题目和篮板答案。': 'Preparing the basketballs and the answers on the boards.',
    '球场已就绪，可以开始投篮。': 'The court is ready for your first shot.',
    '重新开始这场训练？': 'Start this training session over?',
    '本轮成绩会保存，你可以回到球场再投一轮。': 'Your score will be saved before you start another round.',
    直接上场: 'Play now',
    回球场再投一轮: 'Play another round',
    '投完看报告，回场再练薄弱点': 'Review your shots and practice weak spots',
    '先试四球热身，或上传自己的课程资料。': 'Play the four-ball warm-up or bring your own course material.',
    投篮训练: 'Shooting practice',
    把课件带进: 'Take your course to',
    '篮球场。': 'the court.',
    '拿起写着题目的球，投向与你的答案相符的篮筐。': 'Pick up a question and shoot for the backboard that matches it.',
    布置球场: 'Set up the court',
    球场已就绪: 'Your court is ready',
    '进入球场 →': 'Enter court →',
    跳到主要内容: 'Skip to content',
    'EduGame Agent 创建练习': 'EduGame Agent Create practice',
    学习配对工作室: 'Matching Studio',
    学习流程: 'Learning workflow',
    创建练习: 'Create',
    配对练习: 'Matching practice',
    学习报告: 'Learning report',
    连接中: 'Connecting',
    请检查本次操作: 'Check this action',
    重试: 'Retry',
    关闭提示: 'Dismiss',
    把课件变成: 'Turn your notes into',
    '配对练习。': 'matching practice.',
    '选一段课件，或从植物细胞示例开始。': 'Choose a course excerpt or try the plant cell lesson.',
    '每张卡片都有出处，每轮都有自己的复习记录。':
      'Trace each card to its source and keep a record of every round.',
    用细胞讲义试一轮: 'Try the cell lesson',
    '使用自己的资料 ↓': 'Use your own material ↓',
    '植物细胞剖面示意，标注细胞核、叶绿体、液泡等结构':
      'Plant cell diagram showing the nucleus, chloroplast and vacuole.',
    植物细胞: 'Plant cell',
    结构与功能: 'Structure and function',
    学习资料: 'Course material',
    把一份课件拖到这里: 'Drop a course file here',
    支持文档和图片: 'Documents and images',
    选择文件: 'Choose file',
    移除: 'Remove',
    '指定 PDF 页码': 'PDF pages',
    '例如 1,3-5': 'For example, 1,3-5',
    '页码从 1 开始，最多选 10 页。留空使用默认范围。':
      'Select up to 10 pages, starting at 1. Leave blank for the default range.',
    预览文字: 'Preview text',
    '下载校园打印图文示例（PDF）': 'Download the campus printing sample (PDF)',
    练习设置: 'Practice settings',
    学习水平: 'Learner level',
    刚接触这门课: 'New to this course',
    已经有基础: 'Some experience',
    练习目标: 'Learning goal',
    认识概念: 'Recognize concepts',
    区分易混概念: 'Distinguish similar concepts',
    课前预习: 'Prepare for class',
    课后复习: 'Review after class',
    课堂练习: 'Classroom practice',
    难度: 'Difficulty',
    基础: 'Easy',
    标准: 'Standard',
    挑战: 'Challenge',
    期望题量: 'Number of pairs',
    限时练习: 'Timed practice',
    本轮时长: 'Round duration',
    '分析资料并推荐方案 →': 'Analyze and build a plan →',
    制作进度: 'Build progress',
    等待选材: 'Choose material',
    读懂课件: 'Read material',
    '提取知识点，标出原始出处': 'Identify concepts and cite the source',
    确认练习范围: 'Confirm scope',
    挑选这一轮想练的知识点: 'Choose the concepts for this round',
    生成配对卡: 'Build cards',
    '校验配对关系、数量和来源': 'Check the pairs, count and citations',
    开始练习: 'Start practice',
    '配对后查看报告，重练薄弱点': 'Review your round and revisit missed concepts',
    '请选择课件或试用示例。': 'Choose a course file or try the sample.',
    推荐练习方案: 'Practice plan',
    '选择本轮知识点（2 至 12 个）': 'Choose 2–12 concepts',
    本轮难度: 'Round difficulty',
    我已核对本轮知识点与练习设置: 'I have checked the concepts and settings',
    '确认方案并生成游戏 →': 'Confirm and build game →',
    配对卡已就绪: 'Your cards are ready',
    '开始配对 →': 'Start matching →',
    知识点与出处: 'Concepts and sources',
    查看工具调用记录: 'View tool activity',
    '在左栏选一个概念，再到右栏找到对应的描述。':
      'Choose a concept on the left, then its description on the right.',
    '↻ 重新开始': '↻ Restart',
    配对进度: 'Matched',
    本轮错误: 'Mistakes',
    使用提示: 'Hints used',
    已用时间: 'Elapsed',
    配对完成进度: 'Matching progress',
    配对卡片: 'Matching board',
    概念与结构: 'Concepts',
    左侧卡片: 'Concept cards',
    释义与关系: 'Descriptions',
    右侧卡片: 'Description cards',
    配对反馈: 'Feedback',
    重试本次配对: 'Retry this pair',
    同步会话进度: 'Sync progress',
    找一点线索: 'Clues',
    '选中左侧卡片后可以查看提示。': 'Choose a concept to reveal a clue.',
    查看当前概念的提示: 'Reveal a clue',
    '结束并查看报告 →': 'Finish and view report →',
    '可提前结束，剩余知识点会列入复习清单。':
      'Finish at any time. Remaining concepts go on your review list.',
    本轮: 'Your ',
    '下载报告 ↓': 'Download report ↓',
    '再练薄弱知识点 →': 'Practice missed concepts →',
    重玩这组卡片: 'Replay these cards',
    换一份资料: 'Choose new material',
    等待创建练习: 'Create a practice round',
    '去创建练习 →': 'Create practice →',
    资料与隐私: 'Materials and privacy',
    清理本次记录: 'Clear this round',
    关闭: 'Close',
    '学习资料和会话数据保存在服务端。浏览器保存本轮练习的引用，供刷新后继续。可在下方管理这台浏览器上传的资料。':
      'The server stores your files and sessions. This browser keeps a reference so you can resume. Manage files uploaded from this browser below.',
    本机资料: 'Materials from this browser',
    取消: 'Cancel',
    确认: 'Confirm',
    '进入远征 RPG': 'Play expedition RPG',
    '智域矩阵 RPG': 'Noesis Matrix RPG',
    'EduGame Agent 游戏选择': 'EduGame Agent game library',
    '选择游戏': 'Choose a game',
    '预览': 'Preview',
    '预览投篮配对横幅': 'Preview Basketball Matching',
    '预览灯路远征横幅': 'Preview The Lantern Road',
    '预览智域矩阵横幅': 'Preview Noesis Matrix',
    '带上课件手札，乘矿车穿过五道岔口，到龙宫迎战龙王。': 'Carry your course notes through five minecart junctions and face the Dragon King in his palace.',
    '在星图上选一个知识点，读懂知识卡，带上同伴挑战首领。': 'Choose a topic on the star map, study its cards, and take your party into a boss fight.',
    '进入远征': 'Enter the expedition',
    '探索星图': 'Explore the star map',
    '投篮配对': 'Basketball Matching',
    '瞄准写着答案的篮筐': 'Shoot for the hoop with your answer',
    '重制版': 'Remastered',
    '灯路远征': 'The Lantern Road',
    '其他版本': 'Other editions',
    '进入灯路远征原版': 'Play the original Lantern Road',
    '智域矩阵': 'Noesis Matrix',
    '在知识星图上组队迎战': 'Build a party on the knowledge map',
    '灯路远征 RPG': 'Lantern Road RPG',
    '灯路远征(旧版)': 'Lantern Road RPG',
    球场菜单: 'Court menu',
    投篮操作: 'Shooting controls',
    '当前球场使用旧版篮板。请更新服务并重新打开球场，既有成绩保存在学习报告中。':
      'This court uses an older set of backboards. Update the service and reopen the court. Saved results are available in the learning report.',
    '这组题目的篮板数据有误。请重新生成球场。':
      'The backboards for this lesson are incomplete. Generate the court again.',
    入门: 'Beginner',
    有基础: 'Some experience',
    辨析概念: 'Distinguish concepts',
    出处: 'Source',
    '请重新尝试。': 'Please try again.',
    '这个服务模式下的资料清单为空。': 'No material is saved in this service mode.',
    课程资料: 'Course file',
    删除: 'Delete',
    '删除这份资料？': 'Delete this material?',
    确认删除: 'Delete',
    此服务中未找到该资料: 'Material missing from this service',
    '可以保留记录，或仅清除这台浏览器保存的引用。':
      'Keep the record or remove its reference from this browser.',
    清除本机引用: 'Remove local reference',
    '关联记录已删除。文件正在使用，服务重启后会重试清理。':
      'Associated records deleted. The file will be cleaned up when the service restarts.',
    '这份资料及关联练习已删除。': 'Material and related practice deleted.',
    '正在读取资料并整理知识点。': 'Reading your material and identifying concepts.',
    '查看本轮方案，确认想练习的范围。': 'Review your plan and confirm the scope.',
    '正在制作和检查配对卡片。': 'Building and checking the matching cards.',
    '关卡已保存，可以开始配对。': 'Your game is saved and ready to play.',
    '工具执行后，这里会显示名称、状态与耗时。': 'Tool activity and timings will appear here.',
    成功: 'Completed',
    失败: 'Failed',
    '先选择资料、确认方案并创建一轮练习。':
      'Choose material and confirm your plan to start a round.',
    '结束一轮配对后即可查看学习记录。': 'Finish a matching round to view your report.',
    选中的课件: 'Selected material',
    '请在原文件中查看这段文字。': 'Read this passage in the original file.',
    已选资料: 'Material selected',
    '示例讲义读取失败。': 'The sample could not be loaded.',
    '机器学习示例.txt': 'Machine learning sample.txt',
    '细胞结构讲义.txt': 'Plant cell lesson.txt',
    请查看处理提示: 'Check the message',
    '方案数据缺失，请重新推荐。': 'The plan is missing. Generate a new recommendation.',
    待确认: 'Ready for review',
    正在上传: 'Uploading',
    '请先确认本轮练习范围。': 'Confirm the scope before starting.',
    已就绪: 'Ready',
    '请重新开始一轮练习。': 'Start a new round.',
    '完成一次配对即可查看反馈。': 'Make a match to see feedback.',
    '正在整理复习建议…': 'Preparing review advice…',
    '可按报告里的出处回到资料复习。': 'Use the citations to review the material.',
    '进度已同步。': 'Progress synced.',
    剩余时间: 'Time left',
    已上传课件: 'Uploaded material',
    已上传: 'Uploaded',
    设置已更新: 'Settings updated',
    '请点击“分析资料并推荐方案”以应用新的练习设置。':
      'Select “Analyze and build a plan” to apply your settings.',
    '重新开始这组卡片？': 'Restart this set?',
    '本轮成绩将保存，然后开启新的配对会话。':
      'Your current score will be saved before a new round begins.',
    重新开始: 'Restart',
    '结束本轮练习？': 'Finish this round?',
    '本轮记录会立即保存，随后可以查看学习报告。':
      'Your progress will be saved and your report will open.',
    结束并查看报告: 'Finish and view report',
    '清理本次记录？': 'Clear this round?',
    '将删除本次上传的资料、关联关卡和成绩。':
      'This deletes the uploaded file, related games and scores.',
    '将清除这台浏览器中的练习引用。': 'This clears the practice reference in this browser.',
    确认清理: 'Clear round',
    '记录已清理。文件将在服务重启后重试删除。':
      'Records cleared. The file will be removed when the service restarts.',
    '本次记录已清理。': 'Round cleared.',
    示例模式: 'Demo mode',
    云端模型: 'Cloud model',
    本地处理: 'Local processing',
    '材料会发送给已配置的外部模型服务。请上传已获授权、适合共享的内容。':
      'Material is sent to the configured external model. Upload files you have permission to share.',
    '当前使用固定示例讲义，数据保存在本地。':
      'This mode uses a fixed sample and stores data locally.',
    '资料在本地处理。请使用已获授权的课件。':
      'Material is processed locally. Use course files you have permission to share.',
    '试用机器学习讲义 →': 'Try the machine learning lesson →',
    任务排队中: 'Queued',
    正在提取知识: 'Extracting concepts',
    正在推荐方案: 'Preparing plan',
    等待确认: 'Awaiting confirmation',
    正在生成卡片: 'Generating cards',
    正在核验: 'Validating',
    正在生成学习建议: 'Preparing advice',
    处理完成: 'Complete',
    处理失败: 'Failed',
    '请按 1,3-5 的格式填写页码。': 'Enter pages in the format 1,3-5.',
    '页码从 1 开始，每次最多选择 10 页。': 'Use page numbers from 1 and choose up to 10 pages.',
    '每次最多选择 10 页。': 'Choose up to 10 pages.',
    '请选择一份有内容的课件。': 'Choose a nonempty course file.',
    '请使用上传区列出的资料格式。': 'Choose a listed file format.',
    '服务响应格式异常，请重新连接。': 'Invalid service response. Reconnect and try again.',
    '等待服务响应超时，请重试。': 'The request timed out. Please try again.',
    '连接中断，请检查服务后重试。': 'Connection lost. Check the service and try again.',
    '处理失败，请重试。': 'Processing failed. Try again.',
    '服务返回了未知的处理状态。': 'The service returned an unknown status.',
    '处理时间较长，请稍后继续查询。': 'Processing is taking longer. Check back shortly.',
    '游戏配置无效：配对数量必须为 2–12。': 'The game must have 2–12 pairs.',
    '公开游戏配置包含答案字段，请让后端返回 GameConfigPublic。':
      'The server returned an invalid public game.',
    '卡片数量与配对数量不一致。': 'Card and pair counts differ.',
    '请调整课件表述后重新生成可区分的卡片。':
      'Revise the course wording and regenerate distinguishable cards.',
    '卡片 ID 或内容无效。': 'Invalid card ID or content.',
    '会话与游戏不一致或会话状态无效。': 'Invalid session or game mismatch.',
    '判分返回格式无效，请联系后端负责人。': 'The server returned an invalid score.',
    '请参阅原资料对应段落。': 'See the corresponding passage in your material.',
    '挑选这一轮想练的概念。': 'Choose the concepts for this round.',
    已配对: 'Matched',
    已选: 'Selected',
    概念: 'Concept',
    释义: 'Description',
    '正在核对这组配对…': 'Checking this pair…',
    '请重试上次配对或同步进度。': 'Retry your last match or sync your progress.',
    '本轮已结束。': 'Round complete.',
    '请选择左侧概念。': 'Choose a concept on the left.',
    '✓ 配对正确': '✓ Correct match',
    请再选一次: 'Try another match',
    '比较几个描述的关键特征，然后再试一次。': 'Compare the key features and try again.',
    首次配对正确率: 'First-try accuracy',
    总尝试正确率: 'Overall accuracy',
    本轮完成率: 'Completion',
    提示使用次数: 'Hints used',
    逐项复盘: 'Concept review',
    尚未尝试: 'Untried',
    进行中: 'In progress',
    重试后配对: 'Matched on retry',
    使用过提示: 'Used a hint',
    首次正确: 'First try',
    复习建议: 'Review advice',
    '正在整理这一轮的复习建议…': 'Preparing review advice for this round…',
    重新获取建议: 'Refresh advice',
    本轮复习清单为空: 'Review list complete',
  }),
);
const servicePhrases = {
  '请在后端配置出题模型的 API 凭证，或切换为本地模式。': 'Configure the question model credentials on the server or switch to local mode.',
  '请检查后端配置的模型名、凭证和工具调用权限。': 'Check the model name, credentials and tool permissions on the server.',
  '模型服务繁忙，请稍后重试。': 'The model service is busy. Try again shortly.',
  '模型响应超时，请稍后重试或减少本轮题量。': 'The model timed out. Try again or choose fewer questions.',
  '可用知识点较少，请调低题量或增加带定义与出处的资料。': 'Choose fewer questions or add material with definitions and sources.',
  '模型返回的内容需要重新核验，请重试本步或调整方案。': 'The model output needs another check. Try this step again or adjust your plan.',
  '公式校验服务需要 Node.js 22 或更高版本以及仓库内的 KaTeX 文件。': 'Formula validation needs Node.js 22 or later and the bundled KaTeX files.',
  '服务响应超时，请重试本次操作。': 'The service timed out. Retry this operation.',
  '服务返回的数据格式异常，请重试。': 'The service returned data that failed the shared schema checks.',
  '操作失败，请检查服务配置后重试。': 'The operation failed. Check the service configuration and retry.',
  '请上传无密码的 PDF。': 'Please supply a PDF without password protection.',
  '请上传一张不超过 1600 万像素的静态图片。': 'Supply one still image of up to 16 megapixels.',
  '文件损坏或格式与扩展名不符。': 'File contents are unreadable or do not match the extension.',
  '上传内容超过单次请求上限。': 'Upload exceeds the request limit.',
  '请先配置资料提取和出题服务。': 'Material and agent services are not configured',
  '找不到这份资料。': 'Material not found',
  '资料尚未就绪，请查看解析进度。': 'Knowledge is unavailable. Check the extraction job.',
  '找不到这项任务。': 'Job not found',
  '请先确认配对方案，再生成球场。': 'Confirm the matching plan before generating a game',
  '找不到这份方案。': 'Plan not found',
  '这份方案已用其他设置确认。': 'This plan was already confirmed with different settings',
  '这份方案已生成球场。': 'This plan already has a game',
  '所选概念超出本轮资料或练习范围。': "A selected concept is outside this plan's material or practice scope",
  '找不到本轮练习。': 'Session not found',
  '找不到这个球场。': 'Game not found',
  '有一项操作已使用这个编号，请同步进度。': 'This event ID already identifies another action',
  '本轮练习已结束。': 'Session has finished',
  '请选择当前球场里的卡片。': 'Card does not belong to this game or this side',
  '请选择这颗球对应的篮板。': 'This hoop is outside the choices for this ball',
  '这张卡片已经完成配对。': 'A selected card has already been matched',
  '请结束本轮练习后查看报告。': 'Finish the session before requesting the report',
  '请先结束本轮练习。': 'Finish the session first',
  '本轮练习缺少关联资料。': 'This game has no linked source material',
  '本轮没有待复习的薄弱点。': 'This report contains no weak concepts to practice',
  '投篮配对需要至少两个可用文字或公式独立作答的知识点。请选取含完整条件的正文或题目。':
    'Choose material with at least two concepts or questions that can be answered from the text and formulas.',
  '本轮包含一个待复习知识点，并从上一轮加入一个已完成的知识点作对照。':
    'This round pairs one review concept with a completed concept from your last round.',
  '配对内容与选择的语言有出入，请重新生成。': 'The cards use a different language. Generate the round again.',
  '题面含外部图示、原文接句或残缺公式。请重新生成。': 'A question needs a diagram or a missing passage or formula. Generate the round again.',
  '请从 RPG 生成入口确认这份方案。': 'Open the RPG to confirm this plan.',
  '请从 RPG 会话入口打开这一局。': 'Open this round in the RPG.',
  '请安装本机翻译包（python -m scripts.install_question_translation），或启用模型服务后重新出题。':
    'Install the local translation pack with python -m scripts.install_question_translation or enable a model service, then generate the questions again.',
  '请运行 python -m scripts.install_question_translation 安装本机翻译依赖，然后重试。':
    'Install the local translation dependencies with python -m scripts.install_question_translation and try again.',
  '这段资料较长，请使用模型服务翻译，或把讲义整理成完整的短段落。':
    'Use a model service for this long passage, or divide it into shorter paragraphs.',
  '模型翻译未返回完整条目，请重新生成。': 'The translation returned an incomplete entry. Generate it again.',
  '模型翻译返回的字段不完整，请重新生成。': 'The translation left some fields empty. Generate it again.',
  '译文的语言、公式或数值未通过核对。请改用模型服务或带译文的资料重新出题。':
    'The translated language, formula or numerical values failed verification. Use a model service or upload a bilingual copy.',
  '这份资料缺少可核对的学科内容。请选取含原理、例题、论证或清晰图注的正文页。':
    'Choose pages containing a principle, worked example, argument or a clear figure caption.',
  '请在本地 .env 中设置 DEEPSEEK_API_KEY（platform.deepseek.com）；如使用其他兼容服务，再填写 LLM_API_KEY。':
    'Set DEEPSEEK_API_KEY from platform.deepseek.com in the local .env file, or set LLM_API_KEY for another compatible service.',
  '资料分析已达时间上限，请缩小本次选页范围。': 'Analysis timed out. Select fewer pages.',
  '资料读取请求被拒绝，请检查模型名称、服务地区和密钥。':
    'The provider rejected the request. Check the model name, service region and API key.',
  '模型服务未完成资料提取，请稍后重试或缩小选页范围。':
    'The model could not finish extraction. Retry later or select fewer pages.',
  '已识别出试卷。本次未找到能在当前模式下核验答案的完整试题。请上传含题干和解答的版本，或选取带完整条件的题页。':
    'This file is an exam. Upload a paper with complete questions and worked answers, or select pages containing all the conditions needed to solve a problem.',
  '每份资料至少需要三个可区分且有出处的知识点。':
    'Each course needs at least three distinct, source-backed exercises or concepts.',
  '当前材料缺少足够的同类干扰项。请补充相关概念或完整习题，或使用云端出题。':
    'This material needs more comparable choices. Add related concepts or complete exercises, or use cloud question generation.',
  '这局旧题需要补充同类选项。请用原资料重新生成球场，历史学习报告已保留。':
    'This older round needs comparable choices. Generate a new court from the original material. Your previous learning reports are available.',
  '资料达到单次文字处理上限，可按章节拆分后继续。':
    'The text limit was reached. Upload the remaining material by chapter.',
  '本轮提取文字内容。图示关系可在启用视觉模型后提取。':
    'Text was extracted. Enable a vision model to read diagram relationships.',
  '一段原生公式含特殊排版，已跳过该段。可把公式写为 LaTeX 后重新上传。':
    'One passage used unsupported equation formatting. Write that formula as LaTeX and upload it again.',
  '有一幅图超过尺寸或帧数上限，请提供单张静态图。':
    'An image exceeds the size or frame limit. Provide a single still image.',
  '有一幅图的格式需要转换，建议使用 PNG 或 JPEG。': 'Convert the image to PNG or JPEG.',
  '文档解压后超出单次处理上限，请拆分章节再上传。':
    'This document exceeds the unpacked size limit. Upload a chapter at a time.',
  '请使用无密码、无宏的课件副本。': 'Use a copy without a password or macros.',
  '请上传与扩展名相符、可正常打开的 Word 或 PowerPoint 文件。':
    'Choose a working Word or PowerPoint file with the correct extension.',
  '请上传可直接打开的 PDF 副本。': 'Choose an unlocked PDF.',
  '选页适用于 PDF 和 PowerPoint。': 'Page selection is available for PDF and PowerPoint.',
  '请将材料拆分为 32 MiB 以内的文件。': 'Split this material into files up to 32 MiB.',
  '图示关系提取需要启用视觉模型。也可以上传包含术语和定义的文字讲义。':
    'Enable vision to read diagrams or upload a glossary with terms and definitions.',
  '资料读取失败。请检查文件内容，或将所需章节另存后重新上传。':
    'Check that the file opens, or export the chapter separately and upload it again.',
  '资料分析已达时间上限，请缩小选页范围后重试。':
    'Analysis timed out. Select fewer pages and try again.',
  '模型服务未完成资料提取，请检查模型配置或稍后重试。':
    'The model did not finish extraction. Check its settings or try again later.',
  '本轮模型文字调用已达上限，可缩小选页范围后继续。':
    'The text call limit was reached. Select fewer pages and continue.',
  '本轮已收集足够候选，可按章节上传其余内容。':
    'Enough candidates were found. Upload remaining material by chapter.',
  '部分候选包含重复或冲突的配对关系，已留待资料修订。':
    'Some pairs were duplicated or conflicting and were held for review.',
  '所选资料暂未提取到有来源的配对关系，请选择标注更清晰的图示或包含定义的段落。':
    'No sourced pairs were found. Choose a labeled diagram or a paragraph with definitions.',
  '请上传包含「术语：定义」的讲义，或启用模型分析叙述性资料与图示。':
    'Upload a glossary with term and definition pairs, or enable the model to read prose and diagrams.',
  '请从上传这份资料的浏览器删除记录。': 'Delete this record from the browser used for the upload.',
  '资料处理正在进行，请在任务结束后删除。':
    'Wait for processing to finish before deleting the material.',
  '当前服务提供配对练习。请启用支持 RPG 的服务配置。':
    'This server is running matching practice only. Enable a live RPG model service.',
  '请选择含学科内容的正文、例题或讲义页。':
    'Choose pages containing course concepts, worked examples, or lecture prose.',
  '请为这份资料选择互异且有出处的知识点。':
    'Choose distinct, source-backed concepts from this material.',
  '一场远征最多八卷。请缩小知识范围，或调高每卷题量。':
    'An expedition holds up to eight volumes. Narrow your scope or increase concepts per volume.',
  '常规 RPG 需要至少三个有出处的知识点。请扩大范围、补充资料或选择配对练习。':
    'Standard RPG quests need at least three sourced concepts. Expand your scope or add material.',
  '课程资料已移除或还在解析中。':
    'The course material was removed or is still being analyzed.',
  '找不到这次远征。': 'This expedition save could not be found.',
  '卡片校验需要更清楚的证据，请调整知识点或改用另一段资料。':
    'Card validation needs clearer source evidence. Adjust the selected concepts or try another passage.',
  '生成的卡片混入了其他语言的说明，请重新生成。':
    'Generated cards mixed languages. Please generate the round again.',
  '模型未完成必需的工具调用。':
    'The model did not complete the required tool call. Please retry.',
};
for (const [zh, en] of Object.entries(servicePhrases)) english.set(zh, en);
for (const n of [2, 4, 6, 8, 12]) english.set(n + ' 对', n + ' pairs');
for (const n of [2, 3, 5]) english.set(n + ' 分钟', n + ' minutes');
const chinese = new Map([...english].map(([zh, en]) => [en, zh]));
export function currentCopy(text) {
  return getLocale() === 'en' ? (english.get(text) ?? text) : (chinese.get(text) ?? text);
}
const serviceChinese = new Map(Object.entries(servicePhrases).map(([zh, en]) => [en, zh]));
serviceChinese.set('Material not found.', '找不到这份资料。');
export function serviceMessage(text) {
  return getLocale() === 'en' ? ui(text) : (serviceChinese.get(text) ?? text);
}
const countedNotices = [
  [/^已识别试卷，收录 (\d+) 道可核验的题目。另有 (\d+) 个题项需要更清晰的条件、解答或图示。$/,
    'Verified exam questions: $1. Items needing clearer conditions, solutions or diagrams: $2.'],
  [/^本轮可选知识点只有 (\d+) 个，已相应减少卡片数量。$/, 'This round uses all $1 available concepts.'],
  [/^已排除 (\d+) 条缺乏可靠证据、重复或无法显示的知识。$/, 'Entries excluded for missing evidence, duplicates or display issues: $1.'],
  [/^本轮资料支持 (\d+) 对，已从请求的 (\d+) 对减少；请确认。$/, 'This material supports $1 of the $2 requested pairs. Review the selection.'],
  [/^部分薄弱知识不在本轮可靠范围或同一关系内，未纳入本轮：(.*)$/, 'Review concepts outside the scope of this round: $1'],
];
export function ui(text) {
  if (getLocale() !== 'en' || typeof text !== 'string') return text;
  if (english.has(text)) return english.get(text);
  for (const [pattern, replacement] of countedNotices) {
    if (pattern.test(text)) return text.replace(pattern, replacement);
  }
  return text;
}

export function bindStudioChrome() {
  const bindings = [];
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  for (let node; (node = walker.nextNode()); ) {
    const original = node.nodeValue,
      key = original.trim();
    if (english.has(key))
      bindings.push(() => {
        node.nodeValue = original.replace(key, ui(key));
      });
  }
  for (const node of document.querySelectorAll(
    '[aria-label],[placeholder],[alt],meta[name=description]',
  )) {
    for (const attr of ['aria-label', 'placeholder', 'alt', 'content']) {
      const key = node.getAttribute(attr);
      if (english.has(key)) bindings.push(() => node.setAttribute(attr, ui(key)));
    }
  }
  const render = () => {
    for (const apply of bindings) apply();
  };
  render();
  return render;
}
