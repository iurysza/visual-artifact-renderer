# Changelog

## [1.1.0](https://github.com/iurysza/visual-artifact-renderer/compare/v1.0.3...v1.1.0) (2026-12-29)


### Features

* add calendar view to the artifact library ([9f1adbb](https://github.com/iurysza/visual-artifact-renderer/commit/9f1adbbb1018c114adde20530d79ac7c10676291))

## [1.0.3](https://github.com/iurysza/visual-artifact-renderer/compare/v1.0.2...v1.0.3) (2026-12-01)


### Bug Fixes

* **extension:** give create_visual_artifact nodes an items schema ([d9f9491](https://github.com/iurysza/visual-artifact-renderer/commit/d9f9491aec4ecca3cb70342f8413a7359e1b8ead))

## [1.0.2](https://github.com/iurysza/visual-artifact-renderer/compare/v1.0.1...v1.0.2) (2026-11-13)


### Bug Fixes

* **extension:** make visual artifact guidelines opt-in ([#85](https://github.com/iurysza/visual-artifact-renderer/issues/85)) ([977f897](https://github.com/iurysza/visual-artifact-renderer/commit/977f8974fafbd6a48399c1cdd8e5b6dc1653b3cd))

## [1.0.1](https://github.com/iurysza/visual-artifact-renderer/compare/v1.0.0...v1.0.1) (2026-10-12)


### Bug Fixes

* **ci:** install CLI deps before the Cloudflare cloud build ([#58](https://github.com/iurysza/visual-artifact-renderer/issues/58)) ([df49e4e](https://github.com/iurysza/visual-artifact-renderer/commit/df49e4e819c814c631096165e2a2228f5936c509))

## [1.0.0](https://github.com/iurysza/visual-artifact-renderer/compare/v0.10.1...v1.0.0) (2026-10-12)


### ⚠ BREAKING CHANGES

* artifacts that use removed node types no longer validate or render. Keep the 0.10.x CLI to read old artifacts.

### Features

* visual-artifact 1.0 with contract 3 and a searchable library ([#56](https://github.com/iurysza/visual-artifact-renderer/issues/56)) ([9289e1e](https://github.com/iurysza/visual-artifact-renderer/commit/9289e1ea2aa10d2f5d7cf8b10839cba01f0ab4ab))

## [0.10.1](https://github.com/iurysza/visual-artifact-renderer/compare/v0.10.0...v0.10.1) (2026-10-09)


### Bug Fixes

* **serve:** cap annotation mutation bodies ([#54](https://github.com/iurysza/visual-artifact-renderer/issues/54)) ([c385de4](https://github.com/iurysza/visual-artifact-renderer/commit/c385de4e9c5b17b04241820b6fad7c4fa1468a7c))

## [0.10.0](https://github.com/iurysza/visual-artifact-renderer/compare/v0.9.0...v0.10.0) (2026-10-07)


### Features

* **nodes:** add plan, diagram and review nodes from html-plan ([#48](https://github.com/iurysza/visual-artifact-renderer/issues/48)) ([388deef](https://github.com/iurysza/visual-artifact-renderer/commit/388deef5620c5a142276f55b78c9b7f1cfafc12e))

## [0.9.0](https://github.com/iurysza/visual-artifact-renderer/compare/v0.8.0...v0.9.0) (2026-07-27)


### Features

* **extension:** require artifact direction selection ([bdad485](https://github.com/iurysza/visual-artifact-renderer/commit/bdad485e768af4a0940b2cd355257424a190bf88))


### Bug Fixes

* **trace:** support Ruby source analysis ([2499e75](https://github.com/iurysza/visual-artifact-renderer/commit/2499e7567bdeac48119c171b3f699f799177fe6c))

## [0.8.0](https://github.com/iurysza/visual-artifact-renderer/compare/v0.7.1...v0.8.0) (2026-07-27)


### Features

* add trace-tree call overview node ([d0e77fd](https://github.com/iurysza/visual-artifact-renderer/commit/d0e77fd94d11db18c41808c78d0c1339c6686b35))
* **review:** add static execution traces ([31ef78d](https://github.com/iurysza/visual-artifact-renderer/commit/31ef78d8a26b5202cd2bd92b35b2d7be1f14825f))
* **trace:** add boundary-first execution reviews ([86ba3a0](https://github.com/iurysza/visual-artifact-renderer/commit/86ba3a0053e0520e5d5ea2227750a5a1f98b94e0))
* **trace:** add debugger-style call stack ([951bfd8](https://github.com/iurysza/visual-artifact-renderer/commit/951bfd8a917d7825fc53dd5313e63adc4dc73749))
* **trace:** add source-backed API surface reviews ([76fb0e7](https://github.com/iurysza/visual-artifact-renderer/commit/76fb0e75ab46dd96e2b3c15b3e899d29a67b7caf))
* **trace:** verify call stacks against source ([930ed09](https://github.com/iurysza/visual-artifact-renderer/commit/930ed093d673ff25dd7aaddbdbf98889d546b3d5))


### Bug Fixes

* **trace-tree:** support mobile and touch layouts ([68168dc](https://github.com/iurysza/visual-artifact-renderer/commit/68168dcef53c1260ac6ba2f53b103621fb29d18b))
* **trace:** simplify debugger workspace ([dde5071](https://github.com/iurysza/visual-artifact-renderer/commit/dde507116cb227b29ef89a1ffa3409e3bf7965a6))

## [0.7.1](https://github.com/iurysza/visual-artifact-renderer/compare/v0.7.0...v0.7.1) (2026-07-13)


### Bug Fixes

* make artifact library the default home ([ed68194](https://github.com/iurysza/visual-artifact-renderer/commit/ed681940c31034d74b8e5cd452ac8d00c0f29f5d))
* make artifact library the default home ([b7f8040](https://github.com/iurysza/visual-artifact-renderer/commit/b7f8040e7397fe52769d239a66fbfcf3fb9aaf8d))

## [0.7.0](https://github.com/iurysza/visual-artifact-renderer/compare/v0.6.0...v0.7.0) (2026-07-13)


### Features

* add alternative artifact library and root routes ([56380f5](https://github.com/iurysza/visual-artifact-renderer/commit/56380f5d23c75b072d6193f700df1cc4b46f0a76))
* add alternative artifact library and root routes ([31373a0](https://github.com/iurysza/visual-artifact-renderer/commit/31373a08e10955313b176be45f8cea7769e576a5))
* require artifact tags and preserve filters ([1ef34c3](https://github.com/iurysza/visual-artifact-renderer/commit/1ef34c32f2780dbee771ecfb183a5955be7c24f0))


### Bug Fixes

* hide empty artifact type filters ([5f6380e](https://github.com/iurysza/visual-artifact-renderer/commit/5f6380e57bc5a3db5fe4dbd84bf188b5b4e6164c))
* **installer:** remove legacy store migration ([ca3ba52](https://github.com/iurysza/visual-artifact-renderer/commit/ca3ba5243ce31ba18d1a2293df1026cbca8b8d32))
* scope filters and animate home updates ([df6adde](https://github.com/iurysza/visual-artifact-renderer/commit/df6adde6c07610e4534e4f782aabae735d00c3ed))

## [0.6.0](https://github.com/iurysza/visual-artifact-renderer/compare/v0.5.0...v0.6.0) (2026-07-13)


### Features

* **storage:** unify local artifact store ([ef877e1](https://github.com/iurysza/visual-artifact-renderer/commit/ef877e144ae8e423fb16c01d6f1221447dd12576))

## [0.5.0](https://github.com/iurysza/visual-artifact-renderer/compare/v0.4.0...v0.5.0) (2026-07-11)


### Features

* **pi:** add official package install ([e3bf3d1](https://github.com/iurysza/visual-artifact-renderer/commit/e3bf3d18ed7f00d724bc1fa11c5f3424f06aea43))


### Bug Fixes

* harden artifact runtime boundaries ([7bce756](https://github.com/iurysza/visual-artifact-renderer/commit/7bce7566288f271865eb99287478456b8a507282))

## [0.4.0](https://github.com/iurysza/visual-artifact-renderer/compare/v0.3.3...v0.4.0) (2026-07-09)


### Features

* **cli:** add tracked server shutdown ([bfaadb8](https://github.com/iurysza/visual-artifact-renderer/commit/bfaadb892b5785bdcd1693b40698337e2c55ba8f))

## [0.3.3](https://github.com/iurysza/visual-artifact-renderer/compare/v0.3.2...v0.3.3) (2026-07-08)


### Bug Fixes

* **release:** skip incompatible binary smoke tests ([542d984](https://github.com/iurysza/visual-artifact-renderer/commit/542d984cc82aff693cdd69ca0a6e2876aa06186a))

## [0.3.2](https://github.com/iurysza/visual-artifact-renderer/compare/v0.3.1...v0.3.2) (2026-07-08)


### Bug Fixes

* **release:** build shared package before renderer ([b4dde2c](https://github.com/iurysza/visual-artifact-renderer/commit/b4dde2c883d63cf2417d98568afcd819e954a78c))

## [0.3.1](https://github.com/iurysza/visual-artifact-renderer/compare/v0.3.0...v0.3.1) (2026-07-08)


### Bug Fixes

* **cli:** compile contract from shared source ([2de260b](https://github.com/iurysza/visual-artifact-renderer/commit/2de260b46a4245492ad6b9ea29f496edaf12be10))

## [0.3.0](https://github.com/iurysza/visual-artifact-renderer/compare/v0.2.0...v0.3.0) (2026-07-07)


### Features

* **header/image/mermaid:** createdAt, zoom modal, caption redesign ([c8de872](https://github.com/iurysza/visual-artifact-renderer/commit/c8de872f79dcbb8132ffdd5d9edf1f7375e5253a))
* **header/image/mermaid:** createdAt, zoom modal, caption redesign ([069852d](https://github.com/iurysza/visual-artifact-renderer/commit/069852da3dd02b43b52666857d5c85e0a7402333))

## [0.2.0](https://github.com/iurysza/visual-artifact-renderer/compare/v0.1.3...v0.2.0) (2026-07-07)


### Features

* **cloudflare:** BYO publishing with remote annotation persistence ([#4](https://github.com/iurysza/visual-artifact-renderer/issues/4)) ([bb4df35](https://github.com/iurysza/visual-artifact-renderer/commit/bb4df35a5f23a28ea23f8517d030d63cc00c0257))

## [0.1.3](https://github.com/iurysza/visual-artifact-renderer/compare/v0.1.2...v0.1.3) (2026-07-07)


### Bug Fixes

* **data-adapters:** break long URLs and paths on mobile ([ba1a368](https://github.com/iurysza/visual-artifact-renderer/commit/ba1a368961907f6e170aef498af4850fe3c9977a))

## [0.1.2](https://github.com/iurysza/visual-artifact-renderer/compare/v0.1.1...v0.1.2) (2026-07-07)


### Bug Fixes

* **ci:** derive version from root package.json ([266951d](https://github.com/iurysza/visual-artifact-renderer/commit/266951d1502a7e8faee9b2260cc1781cb0e14cdd))
* **ci:** derive version from root package.json ([962368d](https://github.com/iurysza/visual-artifact-renderer/commit/962368d06aabf11cd7122e850110799de478976b))

## [0.1.1](https://github.com/iurysza/visual-artifact-renderer/compare/v0.1.0...v0.1.1) (2026-07-07)


### Bug Fixes

* **ci:** make release-please track the whole repo ([89cfe59](https://github.com/iurysza/visual-artifact-renderer/commit/89cfe59267a60f2ca18f0b294b1753f4bd597085))
* **stepper:** make stepper scrollable on mobile without visible scrollbar ([beaa8e1](https://github.com/iurysza/visual-artifact-renderer/commit/beaa8e1fc2858694bee7ae4ed3df793eb550c9c1))
