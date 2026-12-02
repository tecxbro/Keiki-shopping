// Use E.164 and set verified only after confirming that this campaign agent answers on the line.
export const launch = {
  verified: false,
  number: '',
  displayNumber: '',
  message: 'Find me a silver digicam for this weekend.',
};

export function textAction(config, appleMobile) {
  if (!config.verified || !/^\+[1-9]\d{7,14}$/.test(config.number)) return null;
  const separator = appleMobile ? '&' : '?';
  return {
    href: 'sms:' + config.number + separator + 'body=' + encodeURIComponent(config.message),
    label: config.displayNumber || config.number,
  };
}
