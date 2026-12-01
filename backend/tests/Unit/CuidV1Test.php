<?php

namespace Tests\Unit;

use App\Support\CuidV1;
use PHPUnit\Framework\TestCase;

class CuidV1Test extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->assertTrue(class_exists(CuidV1::class), 'The CUID v1 generator has not been implemented.');
    }

    public function test_it_accepts_a_prisma_cuid_v1_identifier(): void
    {
        $this->assertTrue(CuidV1::isCompatible('cjld2cjxh0000qzrmn831i7rn'));
    }

    public function test_it_rejects_uuid_and_cuid2_shaped_identifiers(): void
    {
        $this->assertFalse(CuidV1::isCompatible('550e8400-e29b-41d4-a716-446655440000'));
        $this->assertFalse(CuidV1::isCompatible('tz4a98xxat96iws9zmbrgj3a'));
    }

    public function test_it_generates_prisma_compatible_ids_without_collisions(): void
    {
        $ids = array_map(static fn (): string => CuidV1::generate(), range(1, 10000));

        $this->assertCount(10000, array_unique($ids));

        foreach ($ids as $id) {
            $this->assertSame(25, strlen($id));
            $this->assertTrue(CuidV1::isCompatible($id));
        }
    }
}
