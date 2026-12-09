package com.voidxarena.app;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    // Standard BridgeActivity without brittle custom route interception.
    // Dynamic match routes use pre-rendered static endpoints with query parameters
    // (/arena/matches/detail?id=..., /arena/matches/slots?id=...),
    // ensuring native asset loading works seamlessly across all platforms.
}
