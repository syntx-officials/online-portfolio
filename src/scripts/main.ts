import { initCarousel } from './carousel';
import { initCredentialSelect } from './credential-select';
import { initCredentialPreview } from './credential-preview';
import { initNotice } from './shop-notice';
import { initInfoSelect } from './info-select';
import { initContactDialog } from './contact-dialog';
import { initLiveContent } from './live-content';

document.querySelectorAll<HTMLElement>('[data-carousel]').forEach(initCarousel);
document.querySelectorAll<HTMLElement>('[data-cred-select]').forEach(initCredentialSelect);
document.querySelectorAll<HTMLElement>('[data-cred-preview]').forEach(initCredentialPreview);
document.querySelectorAll<HTMLElement>('[data-notice]').forEach(initNotice);
document.querySelectorAll<HTMLElement>('[data-info-select]').forEach(initInfoSelect);
document.querySelectorAll<HTMLDialogElement>('[data-contact-dialog]').forEach(initContactDialog);
void initLiveContent(); // after the widgets exist, so they can take the live data
