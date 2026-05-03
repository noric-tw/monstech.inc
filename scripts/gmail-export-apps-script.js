function doGet() {
  var config = {
    queries: ['"M觀點"', '"曼報"'],
    maxThreadsPerQuery: 40,
    maxMessages: 200,
    includeBody: true,
    excludeSubjectPatterns: [
      ' liked M觀點',
      'commented on',
      'restacked'
    ],
    excludeBodyPatterns: [
      'Email from Substack'
    ]
  };

  var messages = exportMatchingMessages_(config);

  return ContentService
    .createTextOutput(JSON.stringify({
      generatedAt: new Date().toISOString(),
      source: 'gmail-apps-script',
      queries: config.queries,
      messages: messages
    }, null, 2))
    .setMimeType(ContentService.MimeType.JSON);
}

function exportMatchingMessages_(config) {
  var results = [];
  var seen = {};

  config.queries.forEach(function(query) {
    var threads = GmailApp.search(query, 0, config.maxThreadsPerQuery);

    threads.forEach(function(thread) {
      thread.getMessages().forEach(function(message) {
        if (results.length >= config.maxMessages) return;

        var subject = safeString_(message.getSubject());
        var from = safeString_(message.getFrom());
        var plainBody = config.includeBody ? safeString_(message.getPlainBody()) : '';
        var htmlBody = config.includeBody ? safeString_(message.getBody()) : '';
        var permalink = buildThreadUrl_(thread.getId(), message.getId());
        var dedupeKey = [subject, from, message.getDate().toISOString()].join('::');

        if (shouldExcludeMessage_(subject, plainBody || htmlBody, config)) return;
        if (seen[dedupeKey]) return;
        seen[dedupeKey] = true;

        results.push({
          subject: subject,
          from: from,
          date: message.getDate().toISOString(),
          text: summarize_(plainBody || htmlBody),
          html: htmlBody ? htmlBody.slice(0, 4000) : '',
          url: permalink,
          labels: thread.getLabels().map(function(label) {
            return label.getName();
          })
        });
      });
    });
  });

  return results
    .sort(function(a, b) {
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    })
    .slice(0, config.maxMessages);
}

function shouldExcludeMessage_(subject, body, config) {
  var normalizedSubject = safeString_(subject).toLowerCase();
  var normalizedBody = safeString_(body).toLowerCase();

  if ((config.excludeSubjectPatterns || []).some(function(pattern) {
    return normalizedSubject.indexOf(String(pattern).toLowerCase()) !== -1;
  })) {
    return true;
  }

  if ((config.excludeBodyPatterns || []).some(function(pattern) {
    return normalizedBody.indexOf(String(pattern).toLowerCase()) !== -1;
  })) {
    return true;
  }

  return false;
}

function summarize_(value) {
  return safeString_(value)
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);
}

function buildThreadUrl_(threadId, messageId) {
  return 'https://mail.google.com/mail/u/0/#all/' + threadId + '?projector=1&messagePartId=' + messageId;
}

function safeString_(value) {
  return String(value || '');
}
