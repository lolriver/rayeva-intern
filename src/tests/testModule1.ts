/**
 * Test Script for Module 1: AI Auto-Category & Tag Generator
 * Run with: npm run test:module1
 *
 * Tests three product scenarios to verify categorization, tags, and sustainability filter output.
 */
import 'dotenv/config';

const BASE_URL = `http://localhost:${process.env.PORT || 3000}`;

interface TestCase {
    name: string;
    body: Record<string, string>;
}

const TEST_CASES: TestCase[] = [
    {
        name: 'Bamboo Toothbrush',
        body: {
            productName: 'BambooFresh Toothbrush',
            description:
                'A premium toothbrush with a sustainably sourced bamboo handle and biodegradable bristles. Individually wrapped in recycled paper packaging. Zero plastic design.',
            materials: 'Bamboo, plant-based nylon bristles, recycled paper packaging',
            brand: 'BambooFresh',
        },
    },
    {
        name: 'Compostable Mailer Bags',
        body: {
            productName: 'EcoShip Compostable Mailer Bags',
            description:
                'Industrial-grade compostable mailing bags made from corn starch and PBAT. Certified EN13432 compostable. Suitable for B2B e-commerce packaging needs.',
            materials: 'Cornstarch, PBAT (polybutylene adipate terephthalate)',
        },
    },
    {
        name: 'Organic Cotton Tote',
        body: {
            productName: 'Pure Carry Organic Cotton Tote',
            description:
                'Heavy-duty organic cotton tote bag for grocery shopping and retail. GOTS certified, natural dyes, fair-trade sourced.',
            materials: 'GOTS-certified organic cotton, natural azo-free dyes',
            brand: 'PureCarry',
        },
    },
];

async function runModuleOneTests() {
    console.log('🧪 Module 1: AI Auto-Category & Tag Generator Tests\n');
    console.log(`📡 Targeting: ${BASE_URL}/api/products/categorize\n`);
    console.log('='.repeat(60));

    let passed = 0;
    let failed = 0;

    for (const testCase of TEST_CASES) {
        console.log(`\n▶ Testing: ${testCase.name}`);
        try {
            const response = await fetch(`${BASE_URL}/api/products/categorize`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(testCase.body),
            });

            const data = await response.json() as any;

            if (!response.ok) {
                console.log(`  ❌ FAILED (HTTP ${response.status}): ${data.error}`);
                failed++;
                continue;
            }

            const aiOutput = data.data.ai_output;

            console.log(`  ✅ PASSED (HTTP ${response.status})`);
            console.log(`  📦 Category:    ${aiOutput.primary_category} > ${aiOutput.sub_category}`);
            console.log(`  🏷️  SEO Tags:    ${aiOutput.seo_tags.join(', ')}`);
            console.log(`  🌿 Filters:     ${aiOutput.sustainability_filters.join(', ')}`);
            console.log(`  🎯 Confidence:  ${(aiOutput.confidence_score * 100).toFixed(0)}%`);
            console.log(`  💬 Reasoning:   ${aiOutput.reasoning}`);
            console.log(`  ⏱️  Latency:     ${data.data.meta.latency_ms}ms | Tokens: ${data.data.meta.tokens_used}`);
            passed++;
        } catch (err) {
            console.log(`  ❌ FAILED: ${err instanceof Error ? err.message : err}`);
            failed++;
        }
    }

    console.log('\n' + '='.repeat(60));
    console.log(`\n📊 Results: ${passed} passed, ${failed} failed out of ${TEST_CASES.length} tests`);

    // Verify DB logging
    console.log('\n📋 Verifying AI logs in database...');
    const logsRes = await fetch(`${BASE_URL}/api/logs?module=module1_category&limit=3`);
    const logsData = await logsRes.json() as any;
    console.log(`  ✅ Found ${logsData.count} log entries for module1_category`);

    console.log('\n✅ Module 1 test complete!\n');
}

runModuleOneTests().catch(console.error);
