import { escapeHtml } from '../../js/utils.js';

const tokens = new Map();
let pending = null;
const tokenKey = (kind, id) => 'noesis.delete.' + kind + '.' + id;
const t = (lang, zh, en) => lang === 'en' ? en : zh;

export function rememberToken(kind, id, token) {
  if (!id || typeof token !== 'string' || !token) return;
  const key = tokenKey(kind, id);
  tokens.set(key, token);
  try { localStorage.setItem(key, token); } catch { /* Keep this session usable. */ }
}

export function deletionToken(kind, id) {
  const key = tokenKey(kind, id);
  try { return tokens.get(key) || localStorage.getItem(key) || ''; }
  catch { return tokens.get(key) || ''; }
}

export function forgetToken(kind, id) {
  const key = tokenKey(kind, id);
  tokens.delete(key);
  try { localStorage.removeItem(key); } catch { /* Private browsing. */ }
}

export function bindImportToken(jobId, campaignId) {
  const token = deletionToken('job', jobId);
  if (token) rememberToken('campaign', campaignId, token);
  forgetToken('job', jobId);
}

export function rememberPendingImport(job) {
  pending = {job_id: job.job_id, campaign_id: job.campaign_id || null};
  try { localStorage.setItem('noesis.pending_import', JSON.stringify(pending)); } catch { /* Session memory remains. */ }
}

export function pendingImport() {
  try {
    const saved = pending || JSON.parse(localStorage.getItem('noesis.pending_import') || 'null');
    return saved && typeof saved.job_id === 'string' ? saved : null;
  } catch { return pending; }
}

export function clearPendingImport(jobId) {
  if (pendingImport()?.job_id !== jobId) return;
  pending = null;
  try { localStorage.removeItem('noesis.pending_import'); } catch { /* Private browsing. */ }
}

export function privacyHTML(capabilities, lang) {
  return '<p class="course-note" data-course-privacy>' + t(lang,
    '课程和进度保存在当前浏览器。选择本地练习时，课件只在本机处理。',
    'Your course and progress stay in this browser. Local practice reads documents on this device.') + '</p>';
}

export function goalLabel(profile, lang) {
  const labels = { preview: ['预习', 'Preview'], study: ['精学', 'Deep study'], review: ['复习', 'Revision'] };
  const pair = labels[profile?.id];
  return pair ? pair[lang === 'en' ? 1 : 0] : t(lang, '原有课程', 'Original course');
}

export function riftOriginLabel(origin, lang) {
  if (origin === 'incorrect') return t(lang, '实际答错', 'Recorded mistake');
  if (origin === 'starter') return t(lang, '起始复习题', 'Starter practice');
  return t(lang, '历史复习项', 'Legacy review item');
}

function reviewLabel(campaign, lang) {
  if (campaign.review_status === 'passed') return t(lang, '已通过本轮模型复核', 'Passed this import’s model review');
  if (campaign.review_status === 'rule_checked') return t(lang, '本地规则检查', 'Local rule checks');
  if (campaign.review_status === 'original') return t(lang, '原始内置课程', 'Original built-in course');
  return t(lang, '历史版本未核验', 'Legacy content: not reviewed by this import workflow');
}

const issueLabels = {
  text_budget: ['超出本章文字处理上限，部分文字未分析', 'Some text exceeded this chapter’s processing limit'],
  image_budget: ['超出本章图像处理上限，图像未分析', 'Image exceeded this chapter’s processing limit'],
  image_limit: ['超出文件图像处理上限，图像未分析', 'Image exceeded this file’s processing limit'],
  page_limit: ['超出页数处理上限，这些页未分析', 'Pages exceeded the processing limit'],
  unreadable_image: ['无法读取图像', 'Image could not be read'],
  offline_image_not_analyzed: ['本地模式未分析这幅图像', 'This image was not analyzed in local mode'],
  insufficient_reviewed_nodes: ['合格知识点不足两个，未发布本章', 'Fewer than two approved topics; chapter not published'],
  insufficient_local_source_pairs: ['本地可提取的术语与定义不足', 'Too few locally extractable terms and definitions'],
  invalid_source_reference: ['引用与资料原文不匹配', 'Citation did not match the original source'],
  invalid_lesson_fields: ['笔记内容或格式未通过检查', 'Lesson content or format failed checks'],
  duplicate_topic: ['知识点重复', 'Duplicate topic'],
  insufficient_valid_questions: ['合格题目不足两道', 'Fewer than two valid questions'],
  question_review_failed: ['题目未通过独立作答或来源审核', 'Question failed independent solving or source review'],
  source_audit_failed: ['知识点未通过来源核查', 'Topic failed source review'],
  profile_mismatch: ['内容不符合本次导入的学习目标', 'Content did not match the selected learning objective'],
  some_questions_rejected: ['部分题目未通过检查，已剔除', 'Some questions failed checks and were removed'],
  review_not_completed: ['审核未完成，未发布未核验内容', 'Review incomplete; unverified content was withheld'],
  request_budget_exhausted: ['模型请求额度用完，仅保留已通过审核的内容', 'Request limit reached; only approved content was kept'],
  missing_tool_call: ['模型未返回要求的工具调用', 'Model did not return the required tool call'],
  model_request_rejected: ['模型服务拒绝请求，请检查配置', 'Model service rejected the request; check configuration'],
  model_unavailable: ['模型服务暂时不可用', 'Model service was unavailable'],
  chapter_processing_failed: ['本章处理失败，未发布', 'Chapter processing failed; chapter was withheld'],
  invalid_image_observations: ['图像识别结果不完整或格式无效', 'Image observations were incomplete or invalid'],
  invalid_chapter_structure: ['生成的章节结构无效', 'Generated chapter structure was invalid'],
  invalid_repair_scope: ['修复内容超出允许范围', 'Repair exceeded the allowed scope'],
  incomplete_review: ['审核没有覆盖全部待审内容', 'Review did not cover every submitted item'],
  invalid_tool_call: ['模型返回了无效的工具调用', 'Model returned an invalid tool call'],
  invalid_tool_arguments: ['工具参数未通过检查', 'Tool arguments failed checks'],
  tool_step_limit: ['工具执行步数达到上限', 'Tool step limit was reached'],
  invalid_model_json: ['模型输出格式无法解析', 'Model output could not be parsed'],
  model_output_truncated: ['模型输出被截断', 'Model output was truncated'],
  invalid_model_response: ['模型返回了无效响应', 'Model returned an invalid response'],
  invalid_model_endpoint: ['模型服务地址配置无效', 'Model endpoint configuration was invalid'],
  unavailable: ['该部分未能完成处理', 'This part could not be processed'],
};

function issueText(issue, lang) {
  if (typeof issue === 'string') return issue;
  const codes = issue?.reason_codes || String(issue?.reason || issue?.message || issue?.detail || issue?.code || '').split(',');
  const reason = codes.map(code => issueLabels[code.trim()]?.[lang === 'en' ? 1 : 0] || code.trim()).join(t(lang, '；', '; '));
  return (issue?.label ? issue.label + ': ' : '') + reason;
}

export function omissionsHTML(issues, lang) {
  return issues?.length ? '<ul data-course-omissions>' + issues.map(issue => '<li>' + escapeHtml(issueText(issue, lang)) + '</li>').join('') + '</ul>' : '';
}

export function sourceReferencesHTML(refs, manifest, lang) {
  if (!refs?.length) return '';
  const sources = new Map((manifest || []).map(source => [source.source_id, source]));
  return '<details class="course-source-quotes"><summary>' + t(lang, '查看来源摘录', 'View source excerpts') + '</summary>' + refs.map(ref => {
    const source = sources.get(ref.source_id);
    const type = ref.kind === 'image' ? t(lang, '视觉识别结果', 'Visual interpretation') : t(lang, '原文摘录', 'Original text excerpt');
    return '<p><strong>' + type + '</strong>: ' + escapeHtml(source?.label || ref.source_id) + '</p><blockquote>' + escapeHtml(ref.quote || '') + '</blockquote><small>' + escapeHtml(ref.source_id) + '</small>';
  }).join('') + '</details>';
}

export function courseMetadataHTML(campaign, lang) {
  const warnings = [...(campaign.warnings || []), ...(campaign.omissions || []).map(issue => issueText(issue, lang))].filter(Boolean);
  const calls = campaign.tool_calls || [];
  const label = escapeHtml(goalLabel(campaign.authoring_profile, lang));
  const stats = campaign.learning_statistics;
  let html = '<details class="course-evidence" data-course-evidence><summary>' + t(lang, '课程来源与检查: ', 'Course sources and checks: ') + label + '</summary>';
  html += '<p>' + escapeHtml(reviewLabel(campaign, lang)) + '</p>';
  if (campaign.authoring_profile) html += '<p>' + t(lang, '本课程按“' + label + '”目标导入。切换学派会改变玩法和推荐；新的课程内容需要重新导入。',
    'Imported for ' + label + '. Changing faction changes gameplay and recommendations; import the files again to create different course content.') + '</p>';
  if (stats) html += '<p data-learning-statistics>' + t(lang,
    '实际作答 ' + Number(stats.total_answers || 0) + ' 次，正确 ' + Number(stats.correct_answers || 0) + ' 次（包含重复尝试）。游戏内等级和资源不代表实际掌握程度。',
    Number(stats.total_answers || 0) + ' recorded answers, ' + Number(stats.correct_answers || 0) + ' correct (including repeated attempts). Game levels and resources do not measure learning mastery.') + '</p>';
  if (campaign.review_status === 'passed') html += '<p>' + t(lang, '模型复核仍可能出错，请结合出处核对重要内容。', 'Model review can miss errors. Check important content against its sources.') + '</p>';
  if (warnings.length) html += '<ul data-course-omissions>' + warnings.map(w => '<li>' + escapeHtml(w) + '</li>').join('') + '</ul>';
  if (campaign.activity_events?.length) {
    html += '<div data-course-activity></div>';
  } else if (calls.length) {
    html += '<details><summary>' + t(lang, '查看处理记录', 'View processing record') + '</summary><ol class="course-tool-log">';
    for (const call of calls) {
      const origin = call.origin || call.caller || call.invoked_by || call.initiator;
      html += '<li><code>' + escapeHtml(call.name || call.tool || '') + '</code> — ' + escapeHtml(origin === 'model' ? t(lang, '模型调用', 'Model call') : t(lang, '程序执行', 'Program step')) + ': ' + escapeHtml(call.status || '') + '</li>';
    }
    html += '</ol></details>';
  }
  return html + '</details>';
}
