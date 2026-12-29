import { LegalText } from '@/components/shared/legal-text';
import { getTermsAndCondition } from '@/lib/api';

export default function TermsOfServiceScreen() {
	return <LegalText title="Hizmet Şartları" load={getTermsAndCondition} />;
}
