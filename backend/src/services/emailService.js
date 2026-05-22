// Email notification service - placeholder implementation
// In production, integrate with SendGrid, AWS SES, or similar

const emailService = {
  async sendAssignmentNotification(email, name, testCaseTitle, projectName) {
    // Placeholder: log the notification
    console.log(`[EMAIL NOTIFICATION] To: ${email}, Subject: Test Case Assigned`);
    console.log(`Hi ${name}, you have been assigned test case "${testCaseTitle}" in project "${projectName}".`);
    return true;
  },

  async sendExecutionNotification(email, name, testCaseTitle, status) {
    console.log(`[EMAIL NOTIFICATION] To: ${email}, Subject: Test Execution Updated`);
    console.log(`Hi ${name}, test case "${testCaseTitle}" status updated to ${status}.`);
    return true;
  },
};

module.exports = emailService;
