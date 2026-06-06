"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ParentLinkedEmail = void 0;
const env_1 = require("../src/env-config/env");
const ParentLinkedEmail = ({ parentName, childName, schoolName, }) => `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <title>New Child Linked to Your Account</title>
    <style>
      body { font-family: Arial, sans-serif; background-color: #f5f6fa; padding: 20px; }
      .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 30px; border-radius: 10px; box-shadow: 0 2px 6px rgba(0,0,0,0.1); }
      h2 { color: #2d3436; }
      .btn { display: inline-block; padding: 10px 20px; background: #0984e3; color: white; border-radius: 6px; text-decoration: none; margin-top: 15px; }
      a { color: white; }
    </style>
  </head>
  <body>
    <div class="container">
      <h2>Hello, ${parentName}</h2>
      <p>A new child <strong>${childName}</strong> has been linked to your parent account at <strong>${schoolName}</strong>.</p>
      <p>You can now view their performance, attendance, and academic updates.</p>
      <a href="${env_1.env.FRONTEND_URL}" class="btn">Go to Dashboard</a>
    </div>
  </body>
</html>
`;
exports.ParentLinkedEmail = ParentLinkedEmail;
//# sourceMappingURL=parent-linked-email.js.map