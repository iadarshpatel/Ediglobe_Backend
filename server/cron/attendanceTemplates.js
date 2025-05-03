export const generateEmailTemplate = (type, name, date, time, address) => `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
    <h2 style="color: ${type === 'in' ? '#2E86C1' : '#27AE60'};">
      ${type === 'in' ? '🕒 Clock-In' : '🔚 Clock-Out'} Successful
    </h2>
    <p>Hello <strong>${name}</strong>,</p>
    <p>We have recorded your <strong>Clock-${type === 'in' ? 'In' : 'Out'}</strong> details as follows:</p>
    <table style="width: 100%; margin-top: 15px; border-collapse: collapse;">
      <tr>
        <td style="padding: 8px; font-weight: bold;">📅 Date:</td>
        <td style="padding: 8px;">${date}</td>
      </tr>
      <tr>
        <td style="padding: 8px; font-weight: bold;">⏰ Time:</td>
        <td style="padding: 8px;">${time}</td>
      </tr>
      <tr>
        <td style="padding: 8px; font-weight: bold;">📍 Location:</td>
        <td style="padding: 8px;">${address}</td>
      </tr>
    </table>
    ${
      type === 'in'
        ? '<p style="margin-top: 20px;">If this was not you, please contact HR immediately.</p>'
        : '<p style="margin-top: 20px;">Thank you for your contribution today!</p>'
    }
    <p style="margin-top: 30px; font-size: 14px; color: #999;">
      This is an automated message from the HR Attendance System.
    </p>
  </div>
`;
