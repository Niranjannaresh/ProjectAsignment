const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create users for all roles
  const password = await bcrypt.hash('password123', 12);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@testcase.com' },
    update: {},
    create: {
      email: 'admin@testcase.com',
      password,
      name: 'Admin User',
      role: 'admin',
    },
  });

  const testLeadUser = await prisma.user.upsert({
    where: { email: 'lead@testcase.com' },
    update: {},
    create: {
      email: 'lead@testcase.com',
      password,
      name: 'Test Lead User',
      role: 'test_lead',
    },
  });

  const testerUser = await prisma.user.upsert({
    where: { email: 'tester@testcase.com' },
    update: {},
    create: {
      email: 'tester@testcase.com',
      password,
      name: 'Tester User',
      role: 'tester',
    },
  });

  const readOnlyUser = await prisma.user.upsert({
    where: { email: 'readonly@testcase.com' },
    update: {},
    create: {
      email: 'readonly@testcase.com',
      password,
      name: 'Read Only User',
      role: 'read_only',
    },
  });

  console.log('Users created.');

  // Create sample project
  const project = await prisma.project.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      name: 'E-Commerce Web Application',
      description: 'Test project for an e-commerce web application including product catalog, cart, checkout, and payment features.',
      version: '2.1.0',
      status: 'Active',
      createdBy: adminUser.id,
    },
  });

  // Add members to project
  const members = [
    { projectId: project.id, userId: adminUser.id, role: 'admin' },
    { projectId: project.id, userId: testLeadUser.id, role: 'test_lead' },
    { projectId: project.id, userId: testerUser.id, role: 'tester' },
    { projectId: project.id, userId: readOnlyUser.id, role: 'read_only' },
  ];

  for (const member of members) {
    await prisma.projectMember.upsert({
      where: { projectId_userId: { projectId: member.projectId, userId: member.userId } },
      update: {},
      create: member,
    });
  }

  console.log('Project and members created.');

  // Create test cases
  const testCasesData = [
    {
      title: 'User Registration - Valid Input',
      description: 'Verify that a new user can register with valid credentials.',
      priority: 'High',
      type: 'Functional',
      preConditions: 'User is on the registration page',
      postConditions: 'User account is created and verification email sent',
      tags: 'registration, auth, smoke',
      projectId: project.id,
      createdBy: testLeadUser.id,
      steps: [
        { stepNumber: 1, action: 'Navigate to the registration page', expectedResult: 'Registration form is displayed with all required fields' },
        { stepNumber: 2, action: 'Enter valid full name', expectedResult: 'Name field accepts input' },
        { stepNumber: 3, action: 'Enter valid email address', expectedResult: 'Email field accepts input' },
        { stepNumber: 4, action: 'Enter password meeting requirements', expectedResult: 'Password field masks input' },
        { stepNumber: 5, action: 'Confirm password', expectedResult: 'Passwords match' },
        { stepNumber: 6, action: 'Click Register button', expectedResult: 'Account created successfully. Redirected to dashboard.' },
      ],
    },
    {
      title: 'User Registration - Invalid Email',
      description: 'Verify error handling for invalid email format during registration.',
      priority: 'Medium',
      type: 'Functional',
      preConditions: 'User is on the registration page',
      postConditions: 'User stays on registration page with error message',
      tags: 'registration, auth, validation',
      projectId: project.id,
      createdBy: testLeadUser.id,
      steps: [
        { stepNumber: 1, action: 'Navigate to the registration page', expectedResult: 'Registration form displayed' },
        { stepNumber: 2, action: 'Enter invalid email (e.g., "notanemail")', expectedResult: 'Email field accepts input' },
        { stepNumber: 3, action: 'Enter valid password', expectedResult: 'Password masked' },
        { stepNumber: 4, action: 'Click Register button', expectedResult: 'Error message displayed: "Please enter a valid email address"' },
      ],
    },
    {
      title: 'Product Search - Basic Functionality',
      description: 'Verify that product search returns relevant results.',
      priority: 'Critical',
      type: 'Functional',
      preConditions: 'User is logged in and on the homepage with products in database',
      postConditions: 'Search results are displayed',
      tags: 'search, product, smoke',
      projectId: project.id,
      createdBy: testLeadUser.id,
      steps: [
        { stepNumber: 1, action: 'Locate the search bar at the top of the page', expectedResult: 'Search bar is visible' },
        { stepNumber: 2, action: 'Type a product name and press Enter', expectedResult: 'Loading indicator shown, then results page appears' },
        { stepNumber: 3, action: 'Verify search results contain the searched product', expectedResult: 'Matching products displayed with name, price, and image' },
        { stepNumber: 4, action: 'Verify result count is displayed', expectedResult: '"Showing X results" message displayed' },
      ],
    },
    {
      title: 'Add to Cart Functionality',
      description: 'Verify that products can be added to the shopping cart.',
      priority: 'Critical',
      type: 'Functional',
      preConditions: 'User is logged in and viewing a product detail page',
      postConditions: 'Product added to cart, cart count updated',
      tags: 'cart, ecommerce, smoke',
      projectId: project.id,
      createdBy: testLeadUser.id,
      steps: [
        { stepNumber: 1, action: 'Navigate to any product detail page', expectedResult: 'Product details displayed with "Add to Cart" button' },
        { stepNumber: 2, action: 'Select product quantity', expectedResult: 'Quantity selector works correctly' },
        { stepNumber: 3, action: 'Click "Add to Cart" button', expectedResult: 'Confirmation toast: "Product added to cart"' },
        { stepNumber: 4, action: 'Check cart icon badge count', expectedResult: 'Cart badge count increases by selected quantity' },
      ],
    },
    {
      title: 'Checkout - Payment Processing',
      description: 'Verify that users can complete checkout with valid payment details.',
      priority: 'Critical',
      type: 'Integration',
      preConditions: 'User has items in cart and is on checkout page',
      postConditions: 'Order placed successfully, confirmation page shown',
      tags: 'checkout, payment, integration',
      projectId: project.id,
      createdBy: testLeadUser.id,
      steps: [
        { stepNumber: 1, action: 'Verify cart items are displayed correctly', expectedResult: 'Items, quantities, and prices are correct' },
        { stepNumber: 2, action: 'Enter shipping address', expectedResult: 'Address form accepts input' },
        { stepNumber: 3, action: 'Select payment method', expectedResult: 'Payment options displayed' },
        { stepNumber: 4, action: 'Enter valid card details', expectedResult: 'Card details accepted' },
        { stepNumber: 5, action: 'Click "Place Order"', expectedResult: 'Order placed. Redirected to confirmation page with order number.' },
      ],
    },
    {
      title: 'Login - Remember Me Functionality',
      description: 'Verify that "Remember Me" persists the login session.',
      priority: 'Medium',
      type: 'Functional',
      preConditions: 'User has registered account',
      postConditions: 'Session persists across browser close',
      tags: 'auth, login, session',
      projectId: project.id,
      createdBy: testLeadUser.id,
      steps: [
        { stepNumber: 1, action: 'Navigate to login page', expectedResult: 'Login form displayed' },
        { stepNumber: 2, action: 'Enter valid credentials', expectedResult: 'Credentials accepted' },
        { stepNumber: 3, action: 'Check "Remember Me" checkbox', expectedResult: 'Checkbox checked' },
        { stepNumber: 4, action: 'Click Login', expectedResult: 'Successfully logged in' },
        { stepNumber: 5, action: 'Close browser and reopen, navigate to homepage', expectedResult: 'User still logged in (session persists)' },
      ],
    },
    {
      title: 'API Rate Limiting - Auth Endpoints',
      description: 'Verify that auth endpoints are properly rate-limited.',
      priority: 'High',
      type: 'API',
      preConditions: 'None',
      postConditions: 'Rate limit exceeded message after too many attempts',
      tags: 'api, security, rate-limiting',
      projectId: project.id,
      createdBy: testLeadUser.id,
      steps: [
        { stepNumber: 1, action: 'Send 6 rapid POST requests to /api/auth/login', expectedResult: 'First 5 requests return 200/401, 6th returns 429' },
        { stepNumber: 2, action: 'Check response headers for rate limit info', expectedResult: 'Rate limit headers present: X-RateLimit-Limit, X-RateLimit-Remaining' },
        { stepNumber: 3, action: 'Wait 15 minutes and retry', expectedResult: 'Requests succeed again' },
      ],
    },
    {
      title: 'UI Responsiveness - Mobile View',
      description: 'Verify that the application renders correctly on mobile screen sizes.',
      priority: 'Medium',
      type: 'UI',
      preConditions: 'User is logged in',
      postConditions: 'Application usable on mobile',
      tags: 'ui, responsive, mobile',
      projectId: project.id,
      createdBy: testLeadUser.id,
      steps: [
        { stepNumber: 1, action: 'Set browser viewport to 375x812 (iPhone X)', expectedResult: 'Layout adjusts to mobile size' },
        { stepNumber: 2, action: 'Verify navigation menu is accessible via hamburger icon', expectedResult: 'Hamburger menu visible and functional' },
        { stepNumber: 3, action: 'Navigate to product listing', expectedResult: 'Products displayed in single-column grid' },
        { stepNumber: 4, action: 'Test form inputs on mobile', expectedResult: 'Inputs are tappable and functional' },
      ],
    },
    {
      title: 'Regression - Search After Cart Update',
      description: 'Verify that search still works after updating cart contents.',
      priority: 'Medium',
      type: 'Regression',
      preConditions: 'User is logged in with items in cart',
      postConditions: 'Search results displayed correctly',
      tags: 'regression, search, cart',
      projectId: project.id,
      createdBy: testLeadUser.id,
      steps: [
        { stepNumber: 1, action: 'Add multiple items to cart', expectedResult: 'Cart updated successfully' },
        { stepNumber: 2, action: 'Perform a product search', expectedResult: 'Search results shown' },
        { stepNumber: 3, action: 'Verify search results are not affected by cart state', expectedResult: 'Results are relevant to search query, not influenced by cart' },
      ],
    },
    {
      title: 'Performance - Page Load Time',
      description: 'Verify that critical pages load within acceptable time.',
      priority: 'High',
      type: 'Regression',
      preConditions: 'Clear browser cache',
      postConditions: 'Pages load within performance budget',
      tags: 'performance, regression, smoke',
      projectId: project.id,
      createdBy: testLeadUser.id,
      steps: [
        { stepNumber: 1, action: 'Measure homepage load time', expectedResult: 'Load time < 2 seconds' },
        { stepNumber: 2, action: 'Measure product listing load time', expectedResult: 'Load time < 3 seconds' },
        { stepNumber: 3, action: 'Measure checkout page load time with 10 cart items', expectedResult: 'Load time < 3 seconds' },
      ],
    },
  ];

  for (const tcData of testCasesData) {
    const { steps, ...tc } = tcData;
    await prisma.testCase.create({
      data: {
        ...tc,
        steps: { create: steps },
      },
    });
  }

  console.log('Test cases created.');

  // Create test suites
  const smokeSuite = await prisma.testSuite.create({
    data: {
      name: 'Smoke Tests',
      description: 'Critical path smoke tests for the e-commerce application',
      projectId: project.id,
      createdBy: testLeadUser.id,
    },
  });

  const regressionSuite = await prisma.testSuite.create({
    data: {
      name: 'Full Regression Suite',
      description: 'Complete regression test suite for release verification',
      projectId: project.id,
      createdBy: testLeadUser.id,
    },
  });

  const authSuite = await prisma.testSuite.create({
    data: {
      name: 'Authentication Tests',
      description: 'Tests covering authentication and authorization features',
      projectId: project.id,
      createdBy: testLeadUser.id,
    },
  });

  // Add test cases to suites
  const allTestCases = await prisma.testCase.findMany({ where: { projectId: project.id } });

  // Smoke suite - first 3 test cases
  for (let i = 0; i < Math.min(3, allTestCases.length); i++) {
    await prisma.testSuiteCase.create({
      data: { suiteId: smokeSuite.id, caseId: allTestCases[i].id },
    });
  }

  // Regression suite - all test cases
  for (const tc of allTestCases) {
    await prisma.testSuiteCase.create({
      data: { suiteId: regressionSuite.id, caseId: tc.id },
    });
  }

  // Auth suite - test cases with auth tags
  const authCases = allTestCases.filter((tc) => tc.tags && tc.tags.includes('auth'));
  for (const tc of authCases) {
    await prisma.testSuiteCase.create({
      data: { suiteId: authSuite.id, caseId: tc.id },
    });
  }

  console.log('Test suites created.');

  // Create sample test executions
  const executionStatuses = ['Pass', 'Pass', 'Pass', 'Fail', 'Pass', 'Blocked', 'Pass', 'Pass', 'Skipped', 'Pass'];
  for (let i = 0; i < Math.min(10, allTestCases.length); i++) {
    const status = executionStatuses[i];
    await prisma.testExecution.create({
      data: {
        testCaseId: allTestCases[i].id,
        executedBy: testerUser.id,
        status,
        comment: status === 'Fail' ? 'Defect found - expected result not matching actual behavior' :
                 status === 'Blocked' ? 'Blocked by dependency issue with payment gateway' :
                 status === 'Skipped' ? 'Skipped due to environment issue' : 'Test executed successfully',
        defectId: status === 'Fail' ? `BUG-${100 + i}` : null,
      },
    });
  }

  console.log('');
  console.log('========================================');
  console.log('  Seeding Complete!');
  console.log('========================================');
  console.log('');
  console.log('Demo Credentials:');
  console.log('------------------');
  console.log('Admin:      admin@testcase.com / password123');
  console.log('Test Lead:  lead@testcase.com / password123');
  console.log('Tester:     tester@testcase.com / password123');
  console.log('Read Only:  readonly@testcase.com / password123');
  console.log('');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
