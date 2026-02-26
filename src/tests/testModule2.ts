/**
 * Test Script for Module 2: AI B2B Proposal Generator
 * Run with: npm run test:module2
 *
 * Tests two realistic B2B client scenarios with different budgets and requirements.
 */
import 'dotenv/config';

const BASE_URL = `http://localhost:${process.env.PORT || 3000}`;

const TEST_CASES = [
    {
        name: 'Wellness Startup (Small Budget)',
        body: {
            clientName: 'GreenPath Wellness Pvt. Ltd.',
            budgetLimitInr: 50000,
            requirements:
                'We are a wellness startup looking to switch our office supplies and personal care items for employees to fully sustainable alternatives. We have around 30 employees.',
            sustainabilityFocus: 'plastic-free, vegan',
            deliveryTimeline: 'within 3 weeks',
        },
    },
    {
        name: 'Hospitality Chain (Large Budget)',
        body: {
            clientName: 'Serenova Hotels Group',
            budgetLimitInr: 350000,
            requirements:
                'We manage 5 boutique hotels and want to replace all single-use plastics across our properties. This includes amenities, cleaning products, kitchen supplies, and guest room products.',
            preferredCategories: ['Personal Care & Hygiene', 'Home & Cleaning', 'Packaging & Bags'],
            sustainabilityFocus: 'compostable, biodegradable, locally-sourced',
            deliveryTimeline: 'end of quarter',
        },
    },
];

async function runModuleTwoTests() {
    console.log('🧪 Module 2: AI B2B Proposal Generator Tests\n');
    console.log(`📡 Targeting: ${BASE_URL}/api/proposals/generate\n`);
    console.log('='.repeat(60));

    let passed = 0;
    let failed = 0;

    for (const testCase of TEST_CASES) {
        console.log(`\n▶ Testing: ${testCase.name}`);
        console.log(`  Budget: ₹${testCase.body.budgetLimitInr.toLocaleString('en-IN')}`);

        try {
            const response = await fetch(`${BASE_URL}/api/proposals/generate`, {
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

            const ai = data.data.ai_output;
            const meta = data.data.meta;

            console.log(`  ✅ PASSED (HTTP ${response.status})`);
            console.log(`  📄 Title:       ${ai.proposal_title}`);
            console.log(`  🛍️  Products:    ${ai.product_mix.length} items selected`);
            ai.product_mix.forEach((p: any) => {
                console.log(`     - ${p.product_name} (Qty: ${p.quantity}, ₹${p.unit_price_inr}/unit = ₹${p.total_price_inr})`);
            });
            console.log(`  💰 Cost:        ₹${ai.cost_breakdown.total_estimated_cost_inr.toLocaleString('en-IN')} / ₹${testCase.body.budgetLimitInr.toLocaleString('en-IN')} (${meta.budget_utilization_percent}% utilized)`);
            console.log(`  🌱 Impact:      ${ai.top_impact_metrics.estimated_plastic_avoided_kg}kg plastic avoided | ${ai.top_impact_metrics.estimated_co2_avoided_kg}kg CO₂ avoided`);
            console.log(`  🏭 Local:       ${ai.top_impact_metrics.local_sourcing_percentage}% locally sourced`);
            console.log(`  📝 Summary:     ${ai.impact_positioning_summary.substring(0, 120)}...`);
            console.log(`  ⏱️  Latency:     ${meta.latency_ms}ms | Tokens: ${meta.tokens_used}`);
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
    const logsRes = await fetch(`${BASE_URL}/api/logs?module=module2_proposal&limit=2`);
    const logsData = await logsRes.json() as any;
    console.log(`  ✅ Found ${logsData.count} log entries for module2_proposal`);

    console.log('\n✅ Module 2 test complete!\n');
}

runModuleTwoTests().catch(console.error);
