import { LegalText } from '@/components/shared/legal-text';
import { getPrivacyPolicy } from '@/lib/api';

export default function PrivacyPolicyScreen() {
	return <LegalText title="Gizlilik Politikası" load={getPrivacyPolicy} />;
}
