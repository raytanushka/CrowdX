
#ifndef GATE_COUNTER_H
#define GATE_COUNTER_H

enum IrSeqState {
    IR_IDLE,
    IR_WAIT_B_FOR_ENTRY,
    IR_WAIT_A_FOR_EXIT
};

struct GateCounter {
    int pinA;
    int pinB;
    IrSeqState state;
    unsigned long stateStartMs;
    unsigned long lastTriggerMs;
    bool prevA;
    bool prevB;
};

#endif
