import { env } from '@/config/env';

const link = 'rounded-md text-primary underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** Both open in a new tab, so that the form keeps what was typed. */
export const TermsLabel = () => (
  <>I agree to the <a href={`${env.siteUrl}/terms`} target="_blank" rel="noopener noreferrer" className={link}>Terms of Service</a> and <a href={`${env.siteUrl}/privacy`} target="_blank" rel="noopener noreferrer" className={link}>Privacy Policy</a>.</>
);
