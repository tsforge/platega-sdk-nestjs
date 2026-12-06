import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Platega } from '@tsforge7/platega-sdk';
import sdk from '../build/index.js';
import constants from '../build/common/constants/index.js';

const { PlategaNestjsModule } = sdk;
const { MODULE_NAME } = constants;
const options = {
    merchantId: 'test-merchant-id',
    secret: 'test-secret',
};

afterEach(() => mock.restoreAll());

describe('PlategaNestjsModule', () => {
    async function compileModule(dynamicModule) {
        const warn = mock.method(Logger.prototype, 'warn', () => {});
        const testingModule = await Test.createTestingModule({
            imports: [dynamicModule],
        }).compile();

        const injectorWarnings = warn.mock.calls.filter((call) =>
            call.arguments.includes('InjectorLogger'),
        );
        assert.deepEqual(injectorWarnings, []);

        return testingModule;
    }

    function assertPlategaConfiguration(testingModule) {
        const plategaApi = testingModule.get(MODULE_NAME);

        assert.ok(plategaApi !== undefined);
        assert.ok(plategaApi instanceof Platega);
        assert.equal(
            plategaApi.verifyCallback({
                'X-MerchantId': options.merchantId,
                'X-Secret': options.secret,
            }),
            true,
        );
        assert.equal(
            plategaApi.verifyCallback({
                'X-MerchantId': options.merchantId,
                'X-Secret': 'invalid-secret',
            }),
            false,
        );
    }

    it('initializes PlategaApi with forRoot configuration without injector warnings', async () => {
        const testingModule = await compileModule(PlategaNestjsModule.forRoot(options));

        try {
            assert.ok(testingModule.get(PlategaNestjsModule) instanceof PlategaNestjsModule);
            assertPlategaConfiguration(testingModule);
        } finally {
            await testingModule.close();
        }
    });

    it('initializes PlategaApi with forRootAsync configuration without injector warnings', async () => {
        const testingModule = await compileModule(
            PlategaNestjsModule.forRootAsync({
                useFactory: () => options,
            }),
        );

        try {
            assert.ok(testingModule.get(PlategaNestjsModule) instanceof PlategaNestjsModule);
            assertPlategaConfiguration(testingModule);
        } finally {
            await testingModule.close();
        }
    });
});
